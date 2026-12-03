import asyncio
import base64
import io
import os
from contextlib import asynccontextmanager
from typing import Literal, Optional

import numpy as np
import scipy.io.wavfile
import torch
from diffusers import AudioLDMPipeline
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field

MODEL_ID = os.getenv("AUDIOLDM_MODEL_ID", "cvssp/audioldm-s-full-v2")
PRELOAD_ON_STARTUP = os.getenv("AUDIOLDM_PRELOAD", "false").lower() == "true"
SAMPLE_RATE = 16000

_pipe: Optional[AudioLDMPipeline] = None
_pipe_lock = asyncio.Lock()


def get_device() -> str:
    return "cuda" if torch.cuda.is_available() else "cpu"


def load_pipeline() -> AudioLDMPipeline:
    global _pipe
    if _pipe is not None:
        return _pipe

    device = get_device()
    dtype = torch.float16 if device == "cuda" else torch.float32
    pipe = AudioLDMPipeline.from_pretrained(MODEL_ID, torch_dtype=dtype)
    pipe = pipe.to(device)
    _pipe = pipe
    return _pipe


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if PRELOAD_ON_STARTUP:
        async with _pipe_lock:
            await asyncio.to_thread(load_pipeline)
    yield


app = FastAPI(
    title="AudioLDM GPU API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class GenerateAudioRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=500)
    negative_prompt: Optional[str] = Field(default="low quality, noise, distortion", max_length=300)
    audio_length_in_s: float = Field(default=5.0, ge=1.0, le=20.0)
    num_inference_steps: int = Field(default=25, ge=5, le=100)
    guidance_scale: float = Field(default=3.5, ge=1.0, le=15.0)
    seed: Optional[int] = Field(default=None, ge=0, le=2147483647)
    response_format: Literal["wav", "base64"] = "wav"


def _synthesize_wav_bytes(req: GenerateAudioRequest) -> bytes:
    pipe = load_pipeline()
    device = get_device()

    generator = None
    if req.seed is not None:
        generator = torch.Generator(device=device).manual_seed(req.seed)

    result = pipe(
        prompt=req.prompt,
        negative_prompt=req.negative_prompt or None,
        num_inference_steps=req.num_inference_steps,
        audio_length_in_s=req.audio_length_in_s,
        guidance_scale=req.guidance_scale,
        generator=generator,
    )
    waveform = np.asarray(result.audios[0], dtype=np.float32)
    waveform = np.clip(waveform, -1.0, 1.0)
    pcm16 = (waveform * 32767.0).astype(np.int16)

    buf = io.BytesIO()
    scipy.io.wavfile.write(buf, SAMPLE_RATE, pcm16)
    return buf.getvalue()


@app.get("/health")
def health():
    cuda_ok = torch.cuda.is_available()
    return {
        "status": "ok",
        "model_id": MODEL_ID,
        "loaded": _pipe is not None,
        "device": get_device(),
        "cuda_available": cuda_ok,
        "gpu_name": torch.cuda.get_device_name(0) if cuda_ok else None,
        "pytorch_version": torch.__version__,
    }


@app.post("/generate")
async def generate_audio(req: GenerateAudioRequest):
    try:
        async with _pipe_lock:
            wav_bytes = await asyncio.to_thread(_synthesize_wav_bytes, req)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio generation failed: {exc}") from exc

    if req.response_format == "base64":
        return JSONResponse(
            {
                "sample_rate": SAMPLE_RATE,
                "audio_base64": base64.b64encode(wav_bytes).decode("ascii"),
                "mime_type": "audio/wav",
            }
        )

    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={"Content-Disposition": 'inline; filename="audioldm.wav"'},
    )
