import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Box, Check, Feather } from 'lucide-react';
import {
  detectHardwareCapabilities,
  FESTIVE_HAND_ITEMS,
  HoverTargetInfo,
  ReindeerPromptInfo,
  RoletaCameraMode,
  RoletaQualityMode,
  RoletaViewport,
  RoletaViewportHandle,
  VillagePickupItem,
  VisualActorKind,
  VisualToastInfo,
} from './three/RoletaViewport';
import { DEFAULT_WHEEL_SLICES, WheelSlice } from './types/roleta';
import { roletaAudio } from './three/roletaAudio';
import { RevealModal } from './components/RevealModal';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { PubgJoystick } from './components/PubgJoystick';

function SnowGlobePortalIcon({
  mode,
  className = '',
}: {
  mode: RoletaCameraMode;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const glassId = `sg-glass-${uid}`;
  const brassId = `sg-brass-${uid}`;
  const arrowId = `sg-arrow-${uid}`;
  const isOutside = mode === 'outside';

  // When outside: globe on right, bright gold arrow sweeping IN from outside left into the dome.
  // When inside: globe on left, bright gold arrow sweeping OUT from inside the dome to outside right.
  const gx = isOutside ? 16.6 : 11.4;

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={glassId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.06" />
        </radialGradient>
        <linearGradient id={brassId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={arrowId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Frosted crystal snow globe sphere */}
      <circle cx={gx} cy="13" r="8.2" fill={`url(#${glassId})`} />

      {/* Crisp snow horizon inside the globe */}
      <path
        d={`M ${gx - 6.3} 17.8 Q ${gx} 16.9 ${gx + 6.3} 17.8`}
        stroke="#e0f2fe"
        strokeOpacity="0.85"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Miniature evergreen pine tree inside the globe so it reads instantly as a Snow Globe */}
      <path
        d={`M ${gx + (isOutside ? 2.1 : -2.1)} 9.2 L ${gx + (isOutside ? 4.8 : 0.6)} 14.1 H ${gx + (isOutside ? -0.6 : -4.8)} Z`}
        fill="#a7f3d0"
        fillOpacity="0.82"
      />
      <path
        d={`M ${gx + (isOutside ? 2.1 : -2.1)} 12.1 L ${gx + (isOutside ? 5.2 : 1.0)} 16.9 H ${gx + (isOutside ? -1.0 : -5.2)} Z`}
        fill="#6ee7b7"
        fillOpacity="0.72"
      />

      {/* Crystal rim arc with intentional portal opening on the side the arrow crosses */}
      {isOutside ? (
        <path
          d={`M ${gx - 6.9} 8.6 A 8.2 8.2 0 1 1 ${gx - 5.9} 18.7`}
          stroke="#e0f2fe"
          strokeOpacity="0.92"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d={`M ${gx + 5.9} 18.7 A 8.2 8.2 0 1 1 ${gx + 6.9} 8.6`}
          stroke="#e0f2fe"
          strokeOpacity="0.92"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}

      {/* Glass dome top specular glint */}
      <path
        d={`M ${gx - 3.6} 7.4 A 5.6 5.6 0 0 1 ${gx + 2.4} 6.5`}
        stroke="#ffffff"
        strokeOpacity="0.78"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Snow globe turned brass & walnut pedestal base */}
      <path
        d={`M ${gx - 6.2} 19.1 H ${gx + 6.2} L ${gx + 7.2} 22.3 H ${gx - 7.2} Z`}
        fill={`url(#${brassId})`}
        stroke="#451a03"
        strokeOpacity="0.65"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path
        d={`M ${gx - 5.7} 19.2 H ${gx + 5.7}`}
        stroke="#fef9c3"
        strokeOpacity="0.85"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Bold directional portal arrow showing entry INTO or exit OUT OF the snow globe */}
      {isOutside ? (
        <g className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-[1.2px]">
          {/* Subtle contrast shadow behind arrow */}
          <path
            d="M 2.6 15.8 C 5.0 13.4, 8.2 13.0, 12.8 13.1"
            stroke="#1a0905"
            strokeOpacity="0.75"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d="M 2.6 15.8 C 5.0 13.4, 8.2 13.0, 12.8 13.1"
            stroke={`url(#${arrowId})`}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 11.4 9.7 L 16.5 13.1 L 11.4 16.5 Z"
            fill="#fef08a"
            stroke="#451a03"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <g className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-[1.2px]">
          {/* Subtle contrast shadow behind arrow */}
          <path
            d="M 11.0 13.5 C 14.5 13.5, 17.8 13.0, 21.8 11.8"
            stroke="#041b12"
            strokeOpacity="0.78"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d="M 11.0 13.5 C 14.5 13.5, 17.8 13.0, 21.8 11.8"
            stroke={`url(#${arrowId})`}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 20.5 8.5 L 25.8 11.2 L 21.6 15.2 Z"
            fill="#fef08a"
            stroke="#451a03"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}

function HeirloomShakeGlobeIcon({
  shaking,
  className = '',
}: {
  shaking: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const glassId = `sg-shk-glass-${uid}`;
  const brassId = `sg-shk-brass-${uid}`;

  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={glassId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.06" />
        </radialGradient>
        <linearGradient id={brassId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>

      {/* Motion shake arcs outside the dome */}
      <g className="transition-opacity duration-150 opacity-85 group-hover:opacity-100">
        <path
          d="M 4.4 9.5 C 2.9 11.6 2.9 14.8 4.4 16.9"
          stroke="#fde047"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 2.3 11.0 C 1.4 12.3 1.4 14.1 2.3 15.4"
          stroke="#fef9c3"
          strokeOpacity="0.75"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M 23.6 9.5 C 25.1 11.6 25.1 14.8 23.6 16.9"
          stroke="#fde047"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M 25.7 11.0 C 26.6 12.3 26.6 14.1 25.7 15.4"
          stroke="#fef9c3"
          strokeOpacity="0.75"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>

      {/* Tilting snow globe core */}
      <g
        className={`origin-[14px_16px] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          shaking ? '-rotate-[13deg] scale-[1.06]' : 'group-hover:-rotate-[7deg]'
        }`}
      >
        <circle
          cx="14"
          cy="12.7"
          r="7.1"
          fill={`url(#${glassId})`}
          stroke="#e0f2fe"
          strokeOpacity="0.92"
          strokeWidth="1.35"
        />

        {/* Snow mound inside the globe */}
        <path
          d="M 8.6 16.9 Q 14 16.0 19.4 16.9"
          stroke="#e0f2fe"
          strokeOpacity="0.88"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Swirling snowflakes inside */}
        <circle cx="11.3" cy="11.2" r="0.95" fill="#ffffff" />
        <circle cx="16.5" cy="10.4" r="0.85" fill="#fef9c3" />
        <circle cx="14.2" cy="13.1" r="1.05" fill="#ffffff" />
        <circle cx="10.9" cy="14.3" r="0.75" fill="#e0f2fe" />
        <circle cx="16.9" cy="14.0" r="0.8" fill="#ffffff" />

        {/* Specular highlight */}
        <path
          d="M 10.6 7.8 A 4.8 4.8 0 0 1 16.1 7.1"
          stroke="#ffffff"
          strokeOpacity="0.78"
          strokeWidth="1.15"
          strokeLinecap="round"
        />

        {/* Brass base */}
        <path
          d="M 8.6 18.7 H 19.4 L 20.4 22.0 H 7.6 Z"
          fill={`url(#${brassId})`}
          stroke="#451a03"
          strokeOpacity="0.65"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        <path
          d="M 9.1 18.8 H 18.9"
          stroke="#fef9c3"
          strokeOpacity="0.85"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function HeirloomAudioIcon({
  muted,
  volume = 1,
  className = '',
}: {
  muted: boolean;
  volume?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const hornId = `sg-horn-${uid}`;
  const isSilent = muted || volume <= 0.001;
  const showOuterWave = !isSilent && volume > 0.45;

  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={hornId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isSilent ? '#fecdd3' : '#fef3c7'} />
          <stop offset="60%" stopColor={isSilent ? '#fda4af' : '#fcd34d'} />
          <stop offset="100%" stopColor={isSilent ? '#9f1239' : '#b45309'} />
        </linearGradient>
      </defs>

      {/* Sculpted acoustic speaker body */}
      <path
        d="M 5.2 11.2 H 8.8 L 14.2 6.8 V 21.2 L 8.8 16.8 H 5.2 C 4.4 16.8 3.9 16.3 3.9 15.5 V 12.5 C 3.9 11.7 4.4 11.2 5.2 11.2 Z"
        fill={`url(#${hornId})`}
        fillOpacity={isSilent ? 0.72 : 0.92}
        stroke={isSilent ? '#ffe4e6' : '#fffbeb'}
        strokeOpacity="0.65"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {isSilent ? (
        <>
          {/* Unmistakable crossed silence bar */}
          <path
            d="M 18.2 10.8 L 23.6 16.2 M 23.6 10.8 L 18.2 16.2"
            stroke="#fda4af"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </>
      ) : (
        <g className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-[0.8px]">
          <path
            d="M 17.5 10.2 C 19.3 11.9 19.3 16.1 17.5 17.8"
            stroke="#fde68a"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M 20.6 7.5 C 23.6 10.7 23.6 17.3 20.6 20.5"
            stroke="#fcd34d"
            strokeOpacity={showOuterWave ? 0.85 : 0.22}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}

function HeirloomFullscreenIcon({
  isFullscreen,
  className = '',
}: {
  isFullscreen: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      {/* Frosted viewport pane in center */}
      <rect
        x="8.2"
        y="8.2"
        width="11.6"
        height="11.6"
        rx="2"
        fill="#bae6fd"
        fillOpacity={isFullscreen ? 0.16 : 0.1}
        stroke="#fde68a"
        strokeOpacity={isFullscreen ? 0.55 : 0.3}
        strokeWidth="1"
      />

      {/* Sculpted brass corner brackets */}
      {isFullscreen ? (
        <g className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-95 origin-center">
          <path d="M 5.4 10.4 H 10.4 V 5.4" stroke="#fef08a" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 22.6 10.4 H 17.6 V 5.4" stroke="#fef08a" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 5.4 17.6 H 10.4 V 22.6" stroke="#fef08a" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 22.6 17.6 H 17.6 V 22.6" stroke="#fef08a" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : (
        <g className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 origin-center">
          <path d="M 5.6 10.6 V 5.6 H 10.6" stroke="#fef3c7" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 17.4 5.6 H 22.4 V 10.6" stroke="#fef3c7" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 5.6 17.4 V 22.4 H 10.6" stroke="#fef3c7" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 22.4 17.4 V 22.4 H 17.4" stroke="#fef3c7" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

function HeirloomSettingsIcon({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gearId = `sg-gear-${uid}`;

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gearId} x1="10%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>

      {/* Precision watchmaker clockwork gear */}
      <g className="origin-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-45">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12.2 4.2C12.2 3.7 12.6 3.3 13.1 3.3H14.9C15.4 3.3 15.8 3.7 15.8 4.2L16.1 5.9C16.8 6.1 17.5 6.4 18.1 6.8L19.5 5.8C19.9 5.5 20.4 5.5 20.8 5.9L22.1 7.2C22.5 7.6 22.5 8.1 22.2 8.5L21.2 9.9C21.6 10.5 21.9 11.2 22.1 11.9L23.8 12.2C24.3 12.2 24.7 12.6 24.7 13.1V14.9C24.7 15.4 24.3 15.8 23.8 15.8L22.1 16.1C21.9 16.8 21.6 17.5 21.2 18.1L22.2 19.5C22.5 19.9 22.5 20.4 22.1 20.8L20.8 22.1C20.4 22.5 19.9 22.5 19.5 22.2L18.1 21.2C17.5 21.6 16.8 21.9 16.1 22.1L15.8 23.8C15.8 24.3 15.4 24.7 14.9 24.7H13.1C12.6 24.7 12.2 24.3 12.2 23.8L11.9 22.1C11.2 21.9 10.5 21.6 9.9 21.2L8.5 22.2C8.1 22.5 7.6 22.5 7.2 22.1L5.9 20.8C5.5 20.4 5.5 19.9 5.8 19.5L6.8 18.1C6.4 17.5 6.1 16.8 5.9 16.1L4.2 15.8C3.7 15.8 3.3 15.4 3.3 14.9V13.1C3.3 12.6 3.7 12.2 4.2 12.2L5.9 11.9C6.1 11.2 6.4 10.5 6.8 9.9L5.8 8.5C5.5 8.1 5.5 7.6 5.9 7.2L7.2 5.9C7.6 5.5 8.1 5.5 8.5 5.8L9.9 6.8C10.5 6.4 11.2 6.1 11.9 5.9L12.2 4.2ZM14 17.8C16.1 17.8 17.8 16.1 17.8 14C17.8 11.9 16.1 10.2 14 10.2C11.9 10.2 10.2 11.9 10.2 14C10.2 16.1 11.9 17.8 14 17.8Z"
          fill={`url(#${gearId})`}
          stroke="#fffbeb"
          strokeOpacity="0.45"
          strokeWidth="0.7"
        />
        <circle cx="14" cy="14" r="2.2" fill="#991b1b" stroke="#fde68a" strokeWidth="0.9" />
      </g>
    </svg>
  );
}

function ActorTargetSvgGlyph({
  kind,
  offsetX = 0,
  offsetY = 0,
  scale = 1,
}: {
  kind: VisualActorKind | 'campfire' | 'bench' | 'telescope';
  offsetX?: number;
  offsetY?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${offsetX} ${offsetY}) scale(${scale})`}>
      {kind === 'bunny' ? (
        <>
          <ellipse cx="26" cy="21" rx="3.8" ry="10" transform="rotate(-10 26 21)" fill="#f8fafc" stroke="#090d16" strokeWidth="2.1" />
          <ellipse cx="38" cy="21" rx="3.8" ry="10" transform="rotate(10 38 21)" fill="#f8fafc" stroke="#090d16" strokeWidth="2.1" />
          <ellipse cx="26" cy="21.5" rx="1.6" ry="5.6" transform="rotate(-10 26 21.5)" fill="#fda4af" />
          <ellipse cx="38" cy="21.5" rx="1.6" ry="5.6" transform="rotate(10 38 21.5)" fill="#fda4af" />
          <ellipse cx="32" cy="37.5" rx="12" ry="10.5" fill="#f8fafc" stroke="#090d16" strokeWidth="2.2" />
          <circle cx="27.5" cy="35" r="1.7" fill="#090d16" />
          <circle cx="36.5" cy="35" r="1.7" fill="#090d16" />
          <path d="M30 39L32 41.2L34 39Z" fill="#fb7185" />
        </>
      ) : kind === 'fox' ? (
        <>
          <path
            d="M19 20L25.5 28.5L32 26.5L38.5 28.5L45 20L47.5 34.5C47.5 43 40.5 48.5 32 48.5C23.5 48.5 16.5 43 16.5 34.5L19 20Z"
            fill="#f97316"
            stroke="#090d16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M19.5 37C23 39.5 27 44 32 44C37 44 41 39.5 44.5 37C43.5 44 38.5 47.5 32 47.5C25.5 47.5 20.5 44 19.5 37Z" fill="#fff7ed" />
          <circle cx="26.5" cy="34.5" r="1.7" fill="#090d16" />
          <circle cx="37.5" cy="34.5" r="1.7" fill="#090d16" />
          <circle cx="32" cy="41.5" r="2.2" fill="#090d16" />
        </>
      ) : kind === 'owl' ? (
        <>
          <path
            d="M19 18L24.5 22C28.5 19.5 35.5 19.5 39.5 22L45 18L43.5 32C43.5 41.5 38.5 48 32 48C25.5 48 20.5 41.5 20.5 32L19 18Z"
            fill="#fef3c7"
            stroke="#090d16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="26.5" cy="29.5" r="4" fill="#fbbf24" stroke="#090d16" strokeWidth="1.5" />
          <circle cx="37.5" cy="29.5" r="4" fill="#fbbf24" stroke="#090d16" strokeWidth="1.5" />
          <circle cx="26.5" cy="29.5" r="1.6" fill="#090d16" />
          <circle cx="37.5" cy="29.5" r="1.6" fill="#090d16" />
          <path d="M29.8 34.5L32 39L34.2 34.5Z" fill="#f97316" stroke="#090d16" strokeWidth="1.1" strokeLinejoin="round" />
        </>
      ) : kind === 'reindeer' ? (
        <>
          <path
            d="M22 25L16 14M19 19.5L24 16M42 25L48 14M45 19.5L40 16"
            stroke="#fef3c7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="32" cy="34.5" rx="11.5" ry="12" fill="#b45309" stroke="#090d16" strokeWidth="2.2" />
          <ellipse cx="32" cy="40.5" rx="7.5" ry="5.5" fill="#fde68a" />
          <circle cx="27.5" cy="31" r="1.7" fill="#090d16" />
          <circle cx="36.5" cy="31" r="1.7" fill="#090d16" />
          <circle cx="32" cy="39.5" r="3" fill="#dc2626" stroke="#090d16" strokeWidth="1.2" />
        </>
      ) : kind === 'elf' ? (
        <>
          <circle cx="32" cy="37" r="10.5" fill="#fde68a" stroke="#090d16" strokeWidth="2.1" />
          <path d="M21.5 34L17 31.5L21.5 38Z" fill="#fde68a" stroke="#090d16" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M42.5 34L47 31.5L42.5 38Z" fill="#fde68a" stroke="#090d16" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="28" cy="35.5" r="1.5" fill="#090d16" />
          <circle cx="36" cy="35.5" r="1.5" fill="#090d16" />
          <path d="M28.5 40.5C30.2 42.5 33.8 42.5 35.5 40.5" stroke="#090d16" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M21 29C24 18 31 12 43 14C39 20 40 25 43 29H21Z"
            fill="#16a34a"
            stroke="#090d16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M20 29H44" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
          <circle cx="43.5" cy="14" r="3" fill="#fde047" stroke="#090d16" strokeWidth="1.5" />
        </>
      ) : kind === 'snowman' ? (
        <>
          <circle cx="32" cy="37" r="11.5" fill="#f0f9ff" stroke="#090d16" strokeWidth="2.2" />
          <path d="M20 26.5H44" stroke="#090d16" strokeWidth="3.6" strokeLinecap="round" />
          <rect x="24" y="15" width="16" height="10.5" rx="2" fill="#1e293b" stroke="#090d16" strokeWidth="2" />
          <path d="M24.5 23.5H39.5" stroke="#dc2626" strokeWidth="2.8" />
          <circle cx="28" cy="34" r="1.6" fill="#090d16" />
          <circle cx="36" cy="34" r="1.6" fill="#090d16" />
          <path d="M32 36.5L41.5 38.5L32 40.5Z" fill="#fb923c" stroke="#090d16" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      ) : kind === 'campfire' ? (
        <>
          <path
            d="M32 14C36.8 19.8 41.5 24.8 41.5 31.2C41.5 36.8 37.3 41 32 41C26.7 41 22.5 36.8 22.5 31.2C22.5 27.1 24.7 23.6 27.3 20.5C27.9 23.4 29.6 25 31.1 25.4C30.7 21.3 31.3 17.5 32 14Z"
            fill="#fb923c"
            stroke="#090d16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M32 25.4C34.7 28.3 36.3 30.6 36.3 33.4C36.3 35.9 34.4 37.9 32 37.9C29.6 37.9 27.7 35.9 27.7 33.4C27.7 31.1 29.1 28.7 32 25.4Z"
            fill="#fde047"
          />
          <path d="M19 47.5L45 42.2M19 42.2L45 47.5" stroke="#090d16" strokeWidth="5.6" strokeLinecap="round" />
          <path d="M19 47.5L45 42.2M19 42.2L45 47.5" stroke="#b45309" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : kind === 'bench' ? (
        <>
          <rect x="17" y="21" width="30" height="7" rx="1.8" fill="#d97706" stroke="#090d16" strokeWidth="2.1" />
          <rect x="15" y="32" width="34" height="6" rx="1.6" fill="#f59e0b" stroke="#090d16" strokeWidth="2.1" />
          <path d="M19.5 28V32M44.5 28V32M19.5 38V47M44.5 38V47" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M27 36L20 50M33 36L40 50M30 35V49" stroke="#090d16" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M27 36L20 50M33 36L40 50M30 35V49" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" />
          <g transform="rotate(-24 31 30)">
            <rect x="14" y="25" width="31" height="9" rx="2.5" fill="#eab308" stroke="#090d16" strokeWidth="2.2" />
            <rect x="39" y="24" width="8" height="11" rx="2" fill="#38bdf8" stroke="#090d16" strokeWidth="2" />
            <rect x="11" y="27" width="5" height="5" rx="1" fill="#1e293b" stroke="#090d16" strokeWidth="1.6" />
          </g>
          <path d="M47 13L48.4 16.6L52 18L48.4 19.4L47 23L45.6 19.4L42 18L45.6 16.6Z" fill="#fde047" stroke="#090d16" strokeWidth="1.2" />
        </>
      )}
    </g>
  );
}

function SnowballSvgGlyph({
  offsetX = 0,
  offsetY = 0,
  scale = 1,
}: {
  offsetX?: number;
  offsetY?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${offsetX} ${offsetY}) scale(${scale})`}>
      <circle cx="32" cy="32" r="14.5" fill="#e0f2fe" stroke="#090d16" strokeWidth="2.3" />
      <path d="M23 26.5C25 22 30 20 35 21.5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M25.5 38C29.5 41.5 36.5 41 40.5 36" stroke="#7dd3fc" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="28" cy="31" r="1.6" fill="#bae6fd" />
    </g>
  );
}

function StowPocketSvgIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      {/* Curved pouch/tray base */}
      <path
        d="M6.5 16.5V19.5C6.5 21.7 8.3 23.5 10.5 23.5H17.5C19.7 23.5 21.5 21.7 21.5 19.5V16.5"
        stroke="#fde68a"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Downward stow arrow */}
      <path
        d="M14 5.5V17.2M9.5 13L14 17.8L18.5 13"
        stroke="#fef08a"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LeftMouseLookPrompt() {
  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-full border-2 border-amber-300 bg-gradient-to-r from-[#0b2432]/95 via-[#0c2a3b]/95 to-[#0b2432]/95 px-4 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.8),0_0_20px_rgba(245,158,11,0.3)] transition-transform hover:scale-105 active:scale-95 cursor-pointer">
      {/* Left-click Mouse + Look Arrows SVG */}
      <svg viewBox="0 0 72 44" fill="none" aria-hidden="true" className="h-8 w-12">
        {/* Click sparks on left button */}
        <g className="animate-pulse">
          <path d="M10.5 6.5L7.8 3.8M6.8 10.2L3.2 9.2M6.5 14.5L3.5 16" stroke="#090d16" strokeWidth="3" strokeLinecap="round" />
          <path d="M10.5 6.5L7.8 3.8M6.8 10.2L3.2 9.2M6.5 14.5L3.5 16" stroke="#fef08a" strokeWidth="1.7" strokeLinecap="round" />
        </g>
        {/* Mouse chassis */}
        <rect x="11" y="9" width="23" height="31" rx="11.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.6" />
        {/* Left button illuminated amber */}
        <path d="M12.1 20.5V19.5A10.4 10.4 0 0 1 21.7 10.2V20.5H12.1Z" fill="#f59e0b" stroke="#fef9c3" strokeWidth="1" />
        {/* Right button muted */}
        <path d="M23.3 10.2A10.4 10.4 0 0 1 32.9 19.5V20.5H23.3V10.2Z" fill="#1e293b" />
        <line x1="22.5" y1="9.8" x2="22.5" y2="21.2" stroke="#090d16" strokeWidth="1.5" />
        <line x1="11.8" y1="21.2" x2="33.2" y2="21.2" stroke="#94a3b8" strokeOpacity="0.65" strokeWidth="1.1" />
        <rect x="20.8" y="12.6" width="3.4" height="6.2" rx="1.7" fill="#f8fafc" stroke="#090d16" strokeWidth="1.1" />
        {/* Camera look / pan arrows */}
        <path d="M54 11V33M43 22H65" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M51 14L54 10L57 14M51 30L54 34L57 30M46 19L42 22L46 25M62 19L66 22L62 25" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="54" cy="22" r="2.8" fill="#fef08a" stroke="#090d16" strokeWidth="1.2" />
      </svg>

      <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-amber-300/35" />

      {/* Esc -> Unlocked Mouse SVG */}
      <span className="hidden sm:inline-flex items-center gap-1.5">
        <kbd className="rounded border border-amber-300/50 bg-[#06141c] px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-200">
          Esc
        </kbd>
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className="h-5 w-5">
          <path d="M6 5L12.5 22L15.4 15.6L21.8 12.7L6 5Z" fill="#e2e8f0" stroke="#090d16" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 18L24 24M24 19.5V24H19.5" stroke="#fde047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );
}

function HoverTargetVisualBadge({ target }: { target: HoverTargetInfo }) {
  return (
    <div className="rounded-full border border-amber-300/45 bg-gradient-to-b from-[#23160d]/95 via-[#101c25]/95 to-[#070f16]/96 p-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(254,240,138,0.22)]">
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-10 w-10">
        {target.kind === 'pickup' ? (
          <>
            <VillageItemSvgGlyph item={target.item} offsetX={2} offsetY={-2} scale={0.95} />
            <path
              d="M14 40C16.8 35.5 22.5 35 25.5 38.5L31.5 35.5C33.5 34.5 35.5 36.8 33.7 38.8L29 44C26.5 46.8 22.7 48.2 18.7 47.6L13.5 46.8L14 40Z"
              fill="#fde68a"
              stroke="#090d16"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
          </>
        ) : target.kind === 'give' ? (
          <>
            <ActorTargetSvgGlyph kind={target.target} offsetX={-4} offsetY={2} scale={0.82} />
            <VillageItemSvgGlyph item={target.item} offsetX={24} offsetY={16} scale={0.65} />
          </>
        ) : target.kind === 'mount' ? (
          <>
            <ActorTargetSvgGlyph kind="reindeer" offsetX={0} offsetY={-4} scale={0.84} />
            <path d="M23 51L32 42L41 51" stroke="#34d399" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : target.kind === 'dismount' ? (
          <>
            <ActorTargetSvgGlyph kind="reindeer" offsetX={0} offsetY={-6} scale={0.8} />
            <path d="M32 37V50M24 44L32 52L40 44" stroke="#38bdf8" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : target.kind === 'pet' ? (
          <>
            <ActorTargetSvgGlyph kind={target.target} offsetX={-3} offsetY={4} scale={0.86} />
            <path
              d="M47 34C47 34 40.5 30 40.5 25.8C40.5 23.4 42.5 21.8 44.5 21.8C45.8 21.8 46.7 22.6 47 23.6C47.3 22.6 48.2 21.8 49.5 21.8C51.5 21.8 53.5 23.4 53.5 25.8C53.5 30 47 34 47 34Z"
              fill="#f43f5e"
              stroke="#090d16"
              strokeWidth="1.8"
            />
          </>
        ) : target.kind === 'talk' ? (
          <>
            <ActorTargetSvgGlyph kind={target.target} offsetX={-4} offsetY={4} scale={0.84} />
            <path
              d="M35 14C35 11.8 36.8 10 39 10H52C54.2 10 56 11.8 56 14V23C56 25.2 54.2 27 52 27H43L37.5 31.5V27C36 26.5 35 25 35 23V14Z"
              fill="#e0f2fe"
              stroke="#090d16"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="41" cy="18.5" r="1.6" fill="#0284c7" />
            <circle cx="45.5" cy="18.5" r="1.6" fill="#0284c7" />
            <circle cx="50" cy="18.5" r="1.6" fill="#0284c7" />
          </>
        ) : target.kind === 'telescope' ? (
          <ActorTargetSvgGlyph kind="telescope" />
        ) : target.kind === 'campfire' ? (
          <>
            <ActorTargetSvgGlyph kind="campfire" offsetX={0} offsetY={target.active ? -3 : 0} scale={0.92} />
            {target.active && (
              <path d="M24 52L32 45L40 52" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            )}
          </>
        ) : (
          <>
            <ActorTargetSvgGlyph kind="bench" offsetX={0} offsetY={-3} scale={0.92} />
            <path
              d={target.sitting ? 'M25 50L32 43L39 50' : 'M25 44L32 51L39 44'}
              stroke={target.sitting ? '#38bdf8' : '#fde047'}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}

function VisualToastPill({ toast }: { toast: VisualToastInfo }) {
  return (
    <div className="rounded-full bg-gradient-to-b from-[#fef08a]/80 via-[#b45309]/65 to-[#451a03]/85 p-[1.5px] shadow-[0_12px_28px_rgba(0,0,0,0.78)]">
      <div className="relative flex items-center justify-center gap-2 rounded-full border border-black/50 bg-gradient-to-b from-[#23160d]/95 via-[#101c25]/95 to-[#070f16]/96 px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(254,240,138,0.22)]">
        {toast.kind === 'pickup' ? (
          <>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-8 w-8">
              <VillageItemSvgGlyph item={toast.item} />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4 text-amber-300">
              <path d="M4 12H19M14 7L19 12L14 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flex items-center gap-1">
              {toast.targets.map((actor) => (
                <svg key={actor} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-7 w-7">
                  <ActorTargetSvgGlyph kind={actor} />
                </svg>
              ))}
            </div>
          </>
        ) : toast.kind === 'loved' ? (
          <>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-8 w-8">
              <ActorTargetSvgGlyph kind={toast.target} />
            </svg>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-7 w-7">
              <VillageItemSvgGlyph item={toast.item} />
            </svg>
            <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-6 w-6">
              <path
                d="M16 27C16 27 6 20.6 6 13.4C6 9.5 9.1 6.8 12.4 6.8C14.3 6.8 15.5 7.9 16 9.3C16.5 7.9 17.7 6.8 19.6 6.8C22.9 6.8 26 9.5 26 13.4C26 20.6 16 27 16 27Z"
                fill="#f43f5e"
                stroke="#090d16"
                strokeWidth="1.8"
              />
            </svg>
            {typeof toast.trustLevel === 'number' && (
              <div className="ml-0.5 flex items-center gap-0.5 border-l border-amber-300/30 pl-2">
                {[1, 2, 3].map((idx) => (
                  <svg key={idx} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
                    <path
                      d="M12 2.8L14.8 8.6L21.2 9.5L16.6 14L17.7 20.4L12 17.4L6.3 20.4L7.4 14L2.8 9.5L9.2 8.6Z"
                      fill={idx <= toast.trustLevel! ? '#fbbf24' : '#1e293b'}
                      stroke={idx <= toast.trustLevel! ? '#fef08a' : '#475569'}
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                ))}
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ml-0.5 h-4 w-4">
                  <path d="M13 2L5 14H12L11 22L19 10H12L13 2Z" fill="#38bdf8" stroke="#090d16" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </>
        ) : toast.kind === 'rejected' ? (
          <>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-8 w-8">
              <ActorTargetSvgGlyph kind={toast.target} />
            </svg>
            <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className="h-5 w-5">
              <circle cx="14" cy="14" r="11" fill="#451a03" stroke="#fbbf24" strokeWidth="1.8" />
              <path d="M11 10.8C11 9.1 12.3 8 14 8C15.7 8 17 9.1 17 10.6C17 12 15.8 12.6 14.8 13.3C14.2 13.7 14 14.2 14 15.2" stroke="#fef08a" strokeWidth="2.1" strokeLinecap="round" />
              <circle cx="14" cy="18.8" r="1.3" fill="#fef08a" />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4 text-amber-300">
              <path d="M4 12H19M14 7L19 12L14 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flex items-center gap-1">
              {toast.preferred.map((it) => (
                <svg key={it} viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-7 w-7">
                  <VillageItemSvgGlyph item={it} />
                </svg>
              ))}
            </div>
          </>
        ) : toast.kind === 'pet' ? (
          <>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-8 w-8">
              <ActorTargetSvgGlyph kind={toast.target} />
            </svg>
            <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-6 w-6">
              <path
                d="M16 27C16 27 6 20.6 6 13.4C6 9.5 9.1 6.8 12.4 6.8C14.3 6.8 15.5 7.9 16 9.3C16.5 7.9 17.7 6.8 19.6 6.8C22.9 6.8 26 9.5 26 13.4C26 20.6 16 27 16 27Z"
                fill="#f43f5e"
                stroke="#090d16"
                strokeWidth="1.8"
              />
            </svg>
          </>
        ) : toast.kind === 'warm' ? (
          <>
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-8 w-8">
              <ActorTargetSvgGlyph kind="campfire" />
            </svg>
            <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className="h-6 w-6">
              {toast.done ? (
                <path
                  d="M14 4L16.3 10.7L23 13L16.3 15.3L14 22L11.7 15.3L5 13L11.7 10.7Z"
                  fill="#fde047"
                  stroke="#090d16"
                  strokeWidth="1.5"
                />
              ) : (
                <>
                  <path d="M8.5 22V12.5C8.5 11.4 9.4 10.5 10.5 10.5C11.6 10.5 12.5 11.4 12.5 12.5V17.5" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M15.5 22V12.5C15.5 11.4 16.4 10.5 17.5 10.5C18.6 10.5 19.5 11.4 19.5 12.5V17.5" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M10.5 6.5C12 4.5 16 4.5 17.5 6.5" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
                </>
              )}
            </svg>
          </>
        ) : (
          <>
            <StowPocketSvgIcon className="h-6 w-6" />
            <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-7 w-7">
              <SnowballSvgGlyph />
            </svg>
          </>
        )}
      </div>
    </div>
  );
}

function MobileActionVisualIcon({ prompt }: { prompt: ReindeerPromptInfo }) {
  const isOfferingTreat = prompt.heldItem !== 'snowball';
  const offeredItem = isOfferingTreat ? (prompt.heldItem as VillagePickupItem) : null;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-10 w-10">
      {prompt.aimedTelescope ? (
        <ActorTargetSvgGlyph kind="telescope" />
      ) : prompt.mountedName ? (
        <>
          <ActorTargetSvgGlyph kind="reindeer" offsetX={0} offsetY={-6} scale={0.8} />
          <path d="M32 37V50M24 44L32 52L40 44" stroke="#38bdf8" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : prompt.isWarming ? (
        <>
          <ActorTargetSvgGlyph kind="campfire" offsetX={0} offsetY={-3} scale={0.86} />
          <path d="M24 52L32 45L40 52" stroke="#38bdf8" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : prompt.aimedCampfire ? (
        <ActorTargetSvgGlyph kind="campfire" />
      ) : prompt.aimedElf ? (
        offeredItem ? (
          <>
            <ActorTargetSvgGlyph kind="elf" offsetX={-5} offsetY={2} scale={0.82} />
            <VillageItemSvgGlyph item={offeredItem} offsetX={24} offsetY={16} scale={0.65} />
          </>
        ) : (
          <>
            <ActorTargetSvgGlyph kind="elf" offsetX={-5} offsetY={4} scale={0.82} />
            <path d="M35 14C35 11.8 36.8 10 39 10H52C54.2 10 56 11.8 56 14V23C56 25.2 54.2 27 52 27H43L37.5 31.5V27C36 26.5 35 25 35 23V14Z" fill="#e0f2fe" stroke="#090d16" strokeWidth="2" />
            <circle cx="41" cy="18.5" r="1.6" fill="#0284c7" />
            <circle cx="45.5" cy="18.5" r="1.6" fill="#0284c7" />
            <circle cx="50" cy="18.5" r="1.6" fill="#0284c7" />
          </>
        )
      ) : prompt.aimedOwl ? (
        offeredItem ? (
          <>
            <ActorTargetSvgGlyph kind="owl" offsetX={-5} offsetY={2} scale={0.82} />
            <VillageItemSvgGlyph item={offeredItem} offsetX={24} offsetY={16} scale={0.65} />
          </>
        ) : (
          <>
            <ActorTargetSvgGlyph kind="owl" offsetX={-5} offsetY={4} scale={0.82} />
            <path d="M35 14C35 11.8 36.8 10 39 10H52C54.2 10 56 11.8 56 14V23C56 25.2 54.2 27 52 27H43L37.5 31.5V27C36 26.5 35 25 35 23V14Z" fill="#fffbeb" stroke="#090d16" strokeWidth="2" />
            <path d="M45.5 14L46.7 17.3L50 18.5L46.7 19.7L45.5 23L44.3 19.7L41 18.5L44.3 17.3Z" fill="#f59e0b" />
          </>
        )
      ) : prompt.aimedSnowman ? (
        offeredItem ? (
          <>
            <ActorTargetSvgGlyph kind="snowman" offsetX={-5} offsetY={2} scale={0.82} />
            <VillageItemSvgGlyph item={offeredItem} offsetX={24} offsetY={16} scale={0.65} />
          </>
        ) : (
          <>
            <ActorTargetSvgGlyph kind="snowman" offsetX={-5} offsetY={4} scale={0.82} />
            <path d="M35 14C35 11.8 36.8 10 39 10H52C54.2 10 56 11.8 56 14V23C56 25.2 54.2 27 52 27H43L37.5 31.5V27C36 26.5 35 25 35 23V14Z" fill="#cffafe" stroke="#090d16" strokeWidth="2" />
            <path d="M41.5 19.5C43 22 48 22 49.5 19.5" stroke="#0891b2" strokeWidth="2.1" strokeLinecap="round" />
          </>
        )
      ) : prompt.pickupStationItem ? (
        <>
          <VillageItemSvgGlyph item={prompt.pickupStationItem} offsetX={2} offsetY={-2} scale={0.95} />
          <path
            d="M14 40C16.8 35.5 22.5 35 25.5 38.5L31.5 35.5C33.5 34.5 35.5 36.8 33.7 38.8L29 44C26.5 46.8 22.7 48.2 18.7 47.6L13.5 46.8L14 40Z"
            fill="#fde68a"
            stroke="#090d16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </>
      ) : prompt.nearbyName ? (
        offeredItem ? (
          <>
            <ActorTargetSvgGlyph kind="reindeer" offsetX={-5} offsetY={2} scale={0.82} />
            <VillageItemSvgGlyph item={offeredItem} offsetX={24} offsetY={16} scale={0.65} />
          </>
        ) : (
          <>
            <ActorTargetSvgGlyph kind="reindeer" offsetX={0} offsetY={-4} scale={0.84} />
            <path d="M23 51L32 42L41 51" stroke="#34d399" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )
      ) : prompt.petAnimalKind ? (
        offeredItem ? (
          <>
            <ActorTargetSvgGlyph kind={prompt.petAnimalKind} offsetX={-5} offsetY={2} scale={0.82} />
            <VillageItemSvgGlyph item={offeredItem} offsetX={24} offsetY={16} scale={0.65} />
          </>
        ) : (
          <>
            <ActorTargetSvgGlyph kind={prompt.petAnimalKind} offsetX={-4} offsetY={4} scale={0.84} />
            <path
              d="M47 34C47 34 40.5 30 40.5 25.8C40.5 23.4 42.5 21.8 44.5 21.8C45.8 21.8 46.7 22.6 47 23.6C47.3 22.6 48.2 21.8 49.5 21.8C51.5 21.8 53.5 23.4 53.5 25.8C53.5 30 47 34 47 34Z"
              fill="#f43f5e"
              stroke="#090d16"
              strokeWidth="1.8"
            />
          </>
        )
      ) : prompt.aimedBench ? (
        <>
          <ActorTargetSvgGlyph kind="bench" offsetX={0} offsetY={-4} scale={0.9} />
          <path d="M25 45L32 52L39 45" stroke="#fde047" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <ActorTargetSvgGlyph kind="bench" offsetX={0} offsetY={-2} scale={0.9} />
          <path d="M25 51L32 44L39 51" stroke="#38bdf8" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

function RightMouseIndicator({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const rightBtnGrad = `rmb-grad-${uid}`;

  return (
    <svg
      viewBox="0 0 40 44"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={rightBtnGrad} x1="20" y1="8" x2="31" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Radiating click sparks on the right button */}
      <g className="animate-pulse">
        <path
          d="M29.5 6.5 L32.2 3.8 M33.2 10.2 L36.8 9.2 M33.5 14.5 L36.5 16.0"
          stroke="#090d16"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M29.5 6.5 L32.2 3.8 M33.2 10.2 L36.8 9.2 M33.5 14.5 L36.5 16.0"
          stroke="#fef08a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>

      {/* Mouse chassis outer dark halo + metallic rim */}
      <rect
        x="7"
        y="9"
        width="23"
        height="31"
        rx="11.5"
        fill="#0f172a"
        stroke="#090d16"
        strokeWidth="3.2"
      />
      <rect
        x="7"
        y="9"
        width="23"
        height="31"
        rx="11.5"
        fill="#0f172a"
        stroke="#e2e8f0"
        strokeOpacity="0.88"
        strokeWidth="1.5"
      />

      {/* Left button (muted inactive) */}
      <path
        d="M8.1 20.5 V19.5 A10.4 10.4 0 0 1 17.7 10.2 V20.5 H8.1 Z"
        fill="#1e293b"
      />

      {/* Right button (brightly illuminated amber/gold) */}
      <path
        d="M19.3 10.2 A10.4 10.4 0 0 1 28.9 19.5 V20.5 H19.3 V10.2 Z"
        fill={`url(#${rightBtnGrad})`}
        stroke="#fef9c3"
        strokeWidth="1"
      />

      {/* Downward tap/press chevron on the right button */}
      <path
        d="M22.3 14.2 L24.6 16.6 L26.9 14.2"
        stroke="#451a03"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Button divider & scroll wheel */}
      <line x1="18.5" y1="9.8" x2="18.5" y2="21.2" stroke="#090d16" strokeWidth="1.6" />
      <line x1="7.8" y1="21.2" x2="29.2" y2="21.2" stroke="#94a3b8" strokeOpacity="0.7" strokeWidth="1.2" />
      <rect
        x="16.8"
        y="12.6"
        width="3.4"
        height="6.2"
        rx="1.7"
        fill="#f8fafc"
        stroke="#090d16"
        strokeWidth="1.1"
      />

      {/* Subtle palm contour shine */}
      <path
        d="M12.5 33.5 C15.2 35.8 21.8 35.8 24.5 33.5"
        stroke="#64748b"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RightMouseVisualPrompt() {
  return (
    <div className="rounded-2xl bg-gradient-to-b from-[#fef08a]/80 via-[#d97706]/70 to-[#78350f]/90 p-[1.5px] shadow-[0_8px_22px_rgba(0,0,0,0.82)]">
      <div className="flex items-center justify-center rounded-[14.5px] border border-black/50 bg-gradient-to-b from-[#23160d]/92 via-[#101c25]/92 to-[#070f16]/94 px-2 py-1.5 shadow-[inset_0_1px_0_rgba(254,240,138,0.22)]">
        <RightMouseIndicator className="h-8 w-8" />
      </div>
    </div>
  );
}

function TelescopeExitIcon({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const arrowGrad = `tele-exit-arrow-${uid}`;

  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={arrowGrad} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {/* Broken dashed optical targeting ring (open on the right for the exit arrow) */}
      <path
        d="M 51.7 47.4 A 25 25 0 1 1 51.7 16.6"
        stroke="#090d16"
        strokeOpacity="0.88"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M 51.7 47.4 A 25 25 0 1 1 51.7 16.6"
        stroke="#38bdf8"
        strokeWidth="2.3"
        strokeDasharray="6 3"
        strokeLinecap="round"
      />

      {/* Miniature telescope & tripod matching the entry reticle symbol, shifted left */}
      <g transform="translate(-5 2) scale(0.84)" style={{ transformOrigin: '32px 32px' }}>
        <path
          d="M27 36L20 50M33 36L40 50M30 35V49"
          stroke="#090d16"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M27 36L20 50M33 36L40 50M30 35V49"
          stroke="#e2e8f0"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g transform="rotate(-24 31 30)">
          <rect
            x="14"
            y="25"
            width="29"
            height="9"
            rx="2.5"
            fill="#eab308"
            stroke="#090d16"
            strokeWidth="2.2"
          />
          <rect
            x="37"
            y="24"
            width="8"
            height="11"
            rx="2"
            fill="#38bdf8"
            stroke="#090d16"
            strokeWidth="2"
          />
          <rect
            x="11"
            y="27"
            width="5"
            height="5"
            rx="1"
            fill="#1e293b"
            stroke="#090d16"
            strokeWidth="1.6"
          />
        </g>
      </g>

      {/* Bold outward portal arrow stepping out of the telescope */}
      <g className="transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-[1.5px]">
        <path
          d="M 38 32 H 55.5"
          stroke="#090d16"
          strokeWidth="6.4"
          strokeLinecap="round"
        />
        <path
          d="M 48.5 24.5 L 58.5 32 L 48.5 39.5 Z"
          fill="#090d16"
          stroke="#090d16"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M 38 32 H 54"
          stroke={`url(#${arrowGrad})`}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M 48.5 24.5 L 58.5 32 L 48.5 39.5 Z"
          fill="#fef08a"
          stroke="#451a03"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

function VillageItemSvgGlyph({
  item,
  offsetX = 0,
  offsetY = 0,
  scale = 1,
}: {
  item: VillagePickupItem;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${offsetX} ${offsetY}) scale(${scale})`}>
      {item === 'carrot' ? (
        <>
          <path
            d="M36 16L44 24L25 43C22.5 45.5 18.8 42.5 20.8 39.2L36 16Z"
            fill="#fb923c"
            stroke="#090d16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M38 15L42 10M41 18L47 14M43 21L49 20" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : item === 'apple' ? (
        <>
          <path
            d="M32 21C25 19.5 19 25 19 32.5C19 40.5 24.5 46 30.5 46C31.6 46 32.4 45.4 33 45.4C33.6 45.4 34.4 46 35.5 46C41.5 46 47 40.5 47 32.5C47 25 41 19.5 34 21L33 22.5Z"
            fill="#ef4444"
            stroke="#090d16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M33 21C33 17 35 14 38 13" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M34 17C37 14 42 14.5 43 18C39.5 19.5 36 19 34 17Z" fill="#4ade80" stroke="#090d16" strokeWidth="1.4" />
        </>
      ) : item === 'fish' ? (
        <>
          <path
            d="M44 26L51 21V39L44 34C40 39 32 41 24 38C18.5 36 15 32.5 14 30C15 27.5 18.5 24 24 22C32 19 40 21 44 26Z"
            fill="#60a5fa"
            stroke="#090d16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="28.5" r="1.7" fill="#090d16" />
          <path d="M29 24C27.5 28 27.5 32 29 36" stroke="#bae6fd" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : item === 'cookie' ? (
        <>
          <circle cx="33" cy="31" r="13.5" fill="#d97706" stroke="#090d16" strokeWidth="2.2" />
          <circle cx="28" cy="27" r="2.1" fill="#451a03" />
          <circle cx="37" cy="25.5" r="1.9" fill="#451a03" />
          <circle cx="34.5" cy="33" r="2.3" fill="#451a03" />
          <circle cx="26.5" cy="35" r="1.8" fill="#451a03" />
          <circle cx="39.5" cy="36" r="1.7" fill="#451a03" />
        </>
      ) : item === 'candycane' ? (
        <>
          <path
            d="M27 45V25C27 18.5 32 15 37.5 15C43 15 46.5 19 46.5 24"
            stroke="#090d16"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M27 45V25C27 18.5 32 15 37.5 15C43 15 46.5 19 46.5 24"
            stroke="#f8fafc"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M27 45V25C27 18.5 32 15 37.5 15C43 15 46.5 19 46.5 24"
            stroke="#ef4444"
            strokeWidth="5.2"
            strokeDasharray="4.5 4.5"
            strokeLinecap="butt"
          />
        </>
      ) : (
        <>
          <rect x="20" y="24" width="24" height="21" rx="3" fill="#10b981" stroke="#090d16" strokeWidth="2.2" />
          <rect x="18" y="20" width="28" height="6" rx="2" fill="#34d399" stroke="#090d16" strokeWidth="2" />
          <path d="M32 20V45M20 33H44" stroke="#f59e0b" strokeWidth="3.5" />
          <path d="M32 20C28 15 24 16 25.5 20M32 20C36 15 40 16 38.5 20" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

const SHOW_MODELS_STUDIO_LINKS = false;

export default function App({
  onNavigateToModels,
}: {
  onNavigateToModels?: () => void;
} = {}) {
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<RoletaViewportHandle | null>(null);

  const [recommendedQuality] = useState<RoletaQualityMode>(
    () => detectHardwareCapabilities().recommendedQuality
  );
  const [slices, setSlices] = useState<WheelSlice[]>(DEFAULT_WHEEL_SLICES);
  const [winner, setWinner] = useState<WheelSlice | null>(null);
  const [cameraMode, setCameraMode] = useState<RoletaCameraMode>('outside');
  const [qualityMode, setQualityMode] = useState<RoletaQualityMode>(() => recommendedQuality);
  const [showFpsMeter, setShowFpsMeter] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('roleta_show_fps_meter');
      if (saved !== null) return saved === 'true';
    } catch {}
    return false;
  });
  const [fps, setFps] = useState(60);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1.0);
  const [musicMuted, setMusicMuted] = useState(false);
  const [isVolumeHovered, setIsVolumeHovered] = useState(false);
  const [volumeScrollHudOpen, setVolumeScrollHudOpen] = useState(false);
  const volumeButtonRef = useRef<HTMLButtonElement | null>(null);
  const volumeScrollTimerRef = useRef<number | null>(null);
  const effectiveVolumeRef = useRef(1.0);
  effectiveVolumeRef.current = muted ? 0 : volume;
  const [lookSensitivity, setLookSensitivity] = useState(1.0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('premios');
  const [removeSortedItem, setRemoveSortedItem] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [isDomeTransitioning, setIsDomeTransitioning] = useState(false);
  const [reindeerPrompt, setReindeerPrompt] = useState<ReindeerPromptInfo>({
    nearbyName: null,
    mountedName: null,
    ridingCueVisible: false,
    heldItem: 'snowball',
    hasCarrot: false,
    nearCarrotStation: false,
    pickupStationItem: null,
    nearbyTrustLevel: 0,
    mountedTrustLevel: 0,
    petAnimalKind: null,
    petAnimalLabel: null,
    aimedElf: false,
    aimedOwl: false,
    aimedSnowman: false,
    aimedTelescope: false,
    aimedBench: false,
    seatLabel: null,
    isSitting: false,
    aimedCampfire: false,
    isWarming: false,
    isFlying: false,
    telescopeActive: false,
    telescopeYawNorm: 0,
    telescopePitchNorm: 0,
    telescopeZoom: 8,
    telescopeZoomPulse: 0,
    hoverTarget: null,
    visualToast: null,
  });
  const [snowHitActive, setSnowHitActive] = useState(false);
  const snowHitTimerRef = useRef<number | null>(null);
  const [globeShakeActive, setGlobeShakeActive] = useState(false);
  const globeShakeTimerRef = useRef<number | null>(null);
  const getActiveFullscreenElement = useCallback(() => {
    if (typeof document === 'undefined') return null;
    const doc = document as unknown as {
      fullscreenElement?: Element | null;
      webkitFullscreenElement?: Element | null;
      webkitCurrentFullScreenElement?: Element | null;
      mozFullScreenElement?: Element | null;
      msFullscreenElement?: Element | null;
    };
    return (
      doc.fullscreenElement ??
      doc.webkitFullscreenElement ??
      doc.webkitCurrentFullScreenElement ??
      doc.mozFullScreenElement ??
      doc.msFullscreenElement ??
      null
    );
  }, []);
  const [isFullscreen, setIsFullscreen] = useState(() => Boolean(getActiveFullscreenElement()));
  const wasPointerLockedRef = useRef(false);
  const cameraModeRef = useRef(cameraMode);
  const settingsOpenRef = useRef(settingsOpen);
  const reindeerPromptRef = useRef(reindeerPrompt);
  cameraModeRef.current = cameraMode;
  settingsOpenRef.current = settingsOpen;
  reindeerPromptRef.current = reindeerPrompt;

  const isMobileDevice = () => {
    if (typeof window === 'undefined') return false;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      window.innerWidth < 900
    );
  };

  const [isMobile, setIsMobile] = useState(isMobileDevice);
  const [isCompactHeight, setIsCompactHeight] = useState(
    () => typeof window !== 'undefined' && window.innerHeight < 440
  );
  const [isViewportPortrait, setIsViewportPortrait] = useState(
    () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth
  );
  const [dismissedPortraitNotice, setDismissedPortraitNotice] = useState(false);
  const isPortrait = isMobile && isViewportPortrait && !dismissedPortraitNotice;

  useEffect(() => {
    const checkViewport = () => {
      setIsMobile(isMobileDevice());
      setIsCompactHeight(window.innerHeight < 440);
      setIsViewportPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
    };
  }, []);

  const handleSpin = useCallback(() => {
    setWinner(null);
    viewportRef.current?.spin();
  }, []);

  const handleSpinStart = useCallback(() => {
    setWinner(null);
  }, []);

  const handleSpinComplete = useCallback((result: WheelSlice) => {
    setWinner(result);
    if (removeSortedItem && slices.length > 2) {
      setSlices((prev) => prev.filter((s) => s.id !== result.id));
    }
  }, [removeSortedItem, slices.length]);

  const canCaptureDesktopPointer = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return !isMobile || Boolean(window.matchMedia?.('(pointer: fine)').matches);
  }, [isMobile]);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
    settingsOpenRef.current = false;
    if (!isPortrait && cameraModeRef.current === 'firstPerson') {
      (document.activeElement as HTMLElement | null)?.blur?.();
      viewportRef.current?.setUiBlocked(false);
      viewportRef.current?.enterFirstPerson(canCaptureDesktopPointer());
    }
  }, [canCaptureDesktopPointer, isPortrait]);

  const handleToggleDomeView = useCallback(() => {
    roletaAudio.playUiClick();
    const nextMode: RoletaCameraMode =
      cameraModeRef.current === 'outside' ? 'firstPerson' : 'outside';
    cameraModeRef.current = nextMode;

    if (nextMode === 'outside') {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      setCameraMode('outside');
      return;
    }

    setWinner(null);
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (!settingsOpenRef.current && !isPortrait) {
      viewportRef.current?.setUiBlocked(false);
      viewportRef.current?.enterFirstPerson(canCaptureDesktopPointer());
    }
    setCameraMode('firstPerson');
  }, [canCaptureDesktopPointer, isPortrait]);

  const handleShakeGlobe = useCallback(() => {
    roletaAudio.unlock();
    const motionEventCtor =
      typeof window !== 'undefined'
        ? (window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> })
        : undefined;
    if (motionEventCtor && typeof motionEventCtor.requestPermission === 'function') {
      motionEventCtor.requestPermission().catch(() => {});
    }
    setGlobeShakeActive(true);
    if (globeShakeTimerRef.current !== null) {
      window.clearTimeout(globeShakeTimerRef.current);
    }
    globeShakeTimerRef.current = window.setTimeout(() => {
      setGlobeShakeActive(false);
    }, 420);
    viewportRef.current?.shakeGlobe(1.05);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      roletaAudio.setMuted(next);
      if (!next) {
        if (volume <= 0.001) {
          setVolume(0.5);
          roletaAudio.setMasterVolume(0.5);
        }
        roletaAudio.unlock();
      }
      return next;
    });
  }, [volume]);

  const handleChangeVolume = useCallback((nextVolume: number) => {
    const clamped = Math.round(Math.max(0, Math.min(1, nextVolume)) * 100) / 100;
    setVolume(clamped);
    roletaAudio.setMasterVolume(clamped);
    if (clamped <= 0.001) {
      setMuted(true);
      roletaAudio.setMuted(true);
    } else {
      setMuted(false);
      roletaAudio.setMuted(false);
      roletaAudio.unlock();
    }
  }, []);

  const handleChangeVolumeRef = useRef(handleChangeVolume);
  handleChangeVolumeRef.current = handleChangeVolume;

  useEffect(() => {
    const btn = volumeButtonRef.current;
    if (!btn) return;

    const onVolumeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rawDelta = Math.abs(e.deltaY) >= 0.01 ? e.deltaY : -e.deltaX;
      if (Math.abs(rawDelta) < 0.01) return;

      const step = 0.05;
      const dir = rawDelta < 0 ? 1 : -1;
      const next = Math.round(
        Math.max(0, Math.min(1, effectiveVolumeRef.current + dir * step)) * 100
      ) / 100;

      effectiveVolumeRef.current = next;
      handleChangeVolumeRef.current(next);

      setVolumeScrollHudOpen(true);
      if (volumeScrollTimerRef.current !== null) {
        window.clearTimeout(volumeScrollTimerRef.current);
      }
      volumeScrollTimerRef.current = window.setTimeout(() => {
        setVolumeScrollHudOpen(false);
        volumeScrollTimerRef.current = null;
      }, 950);
    };

    btn.addEventListener('wheel', onVolumeWheel, { passive: false });
    return () => {
      btn.removeEventListener('wheel', onVolumeWheel);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (volumeScrollTimerRef.current !== null) {
        window.clearTimeout(volumeScrollTimerRef.current);
      }
    };
  }, []);

  const handleToggleFpsMeter = useCallback((val: boolean) => {
    setShowFpsMeter(val);
    try {
      localStorage.setItem('roleta_show_fps_meter', String(val));
    } catch {}
  }, []);

  const handleToggleMusic = useCallback((muteState?: boolean) => {
    setMusicMuted((prev) => {
      const next = typeof muteState === 'boolean' ? muteState : !prev;
      roletaAudio.setMusicMuted(next);
      if (!next) {
        roletaAudio.unlock();
      }
      return next;
    });
  }, []);

  const handlePointerLockChange = useCallback((locked: boolean) => {
    setIsPointerLocked(locked);
    wasPointerLockedRef.current = locked;
  }, []);

  const handlePlayerSnowballHit = useCallback(() => {
    setSnowHitActive(true);
    if (snowHitTimerRef.current !== null) {
      window.clearTimeout(snowHitTimerRef.current);
    }
    snowHitTimerRef.current = window.setTimeout(() => {
      setSnowHitActive(false);
      snowHitTimerRef.current = null;
    }, 650);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const doc = document as unknown as {
      fullscreenEnabled?: boolean;
      webkitFullscreenEnabled?: boolean;
      exitFullscreen?: () => Promise<void> | void;
      webkitExitFullscreen?: () => Promise<void> | void;
      mozCancelFullScreen?: () => Promise<void> | void;
      msExitFullscreen?: () => Promise<void> | void;
    };

    type FullscreenTarget = HTMLElement & {
      requestFullscreen?: (options?: FullscreenOptions) => Promise<void> | void;
      webkitRequestFullscreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };

    const isCurrentlyFullscreen = Boolean(getActiveFullscreenElement());

    if (isCurrentlyFullscreen) {
      try {
        const res =
          doc.exitFullscreen?.() ??
          doc.webkitExitFullscreen?.() ??
          doc.mozCancelFullScreen?.() ??
          doc.msExitFullscreen?.();
        if (res && typeof (res as Promise<void>).catch === 'function') {
          (res as Promise<void>).catch(() => {});
        }
      } catch {
        // Ignore exit error
      }
      roletaAudio.playUiClick();
      return;
    }

    const targets = [
      document.documentElement as FullscreenTarget | null,
      appRootRef.current as FullscreenTarget | null,
      document.body as FullscreenTarget | null,
    ].filter((el): el is FullscreenTarget => Boolean(el));

    const tryRequest = (idx: number) => {
      if (idx >= targets.length) {
        return;
      }

      const target = targets[idx];
      const req =
        target.requestFullscreen ||
        target.webkitRequestFullscreen ||
        target.mozRequestFullScreen ||
        target.msRequestFullscreen;

      if (!req) {
        tryRequest(idx + 1);
        return;
      }

      try {
        const res = req.call(target);
        if (res && typeof (res as Promise<void>).catch === 'function') {
          (res as Promise<void>).catch(() => {
            tryRequest(idx + 1);
          });
        }
      } catch {
        tryRequest(idx + 1);
      }
    };

    tryRequest(0);
    roletaAudio.playUiClick();
  }, [getActiveFullscreenElement]);

  useEffect(() => {
    const updateFullscreenState = () => {
      setIsFullscreen(Boolean(getActiveFullscreenElement()));
    };
    document.addEventListener('fullscreenchange', updateFullscreenState);
    document.addEventListener('webkitfullscreenchange', updateFullscreenState);
    document.addEventListener('mozfullscreenchange', updateFullscreenState);
    document.addEventListener('MSFullscreenChange', updateFullscreenState);
    document.addEventListener('fullscreenerror', updateFullscreenState);
    document.addEventListener('webkitfullscreenerror', updateFullscreenState);
    return () => {
      document.removeEventListener('fullscreenchange', updateFullscreenState);
      document.removeEventListener('webkitfullscreenchange', updateFullscreenState);
      document.removeEventListener('mozfullscreenchange', updateFullscreenState);
      document.removeEventListener('MSFullscreenChange', updateFullscreenState);
      document.removeEventListener('fullscreenerror', updateFullscreenState);
      document.removeEventListener('webkitfullscreenerror', updateFullscreenState);
      if (snowHitTimerRef.current !== null) {
        window.clearTimeout(snowHitTimerRef.current);
      }
    };
  }, [getActiveFullscreenElement]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (settingsOpen) {
          handleCloseSettings();
          return;
        }
        if (winner) {
          setWinner(null);
          return;
        }
        if (reindeerPromptRef.current.telescopeActive) {
          viewportRef.current?.exitTelescope();
          return;
        }
        // If pointer was already unlocked or outside, toggle settings modal
        if (!document.pointerLockElement) {
          setSettingsOpen(true);
        }
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Toggle settings with shortcut 'C'
      if (e.code === 'KeyC' || e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        if (!e.repeat && !isPortrait) {
          roletaAudio.playUiClick();
          if (settingsOpen) {
            handleCloseSettings();
          } else {
            if (document.pointerLockElement) {
              document.exitPointerLock?.();
            }
            setSettingsOpen(true);
          }
        }
        return;
      }

      // Toggle audio mute with shortcut 'M'
      if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        if (!e.repeat) {
          handleToggleMute();
        }
        return;
      }

      // Toggle fullscreen with shortcut 'E'
      if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        if (!e.repeat) {
          handleToggleFullscreen();
        }
        return;
      }

      if (settingsOpen || isPortrait || (winner && cameraMode === 'outside')) {
        if (e.code === 'Space') {
          e.preventDefault();
        }
        if (winner && !settingsOpen && !isPortrait && e.key === 'Enter') {
          setWinner(null);
        }
        return;
      }

      if (e.code === 'KeyQ' || e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        if (!e.repeat) {
          handleToggleDomeView();
        }
        return;
      }

      if (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (!e.repeat) {
          handleShakeGlobe();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (cameraMode === 'outside') {
          handleShakeGlobe();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cameraMode, handleCloseSettings, handleShakeGlobe, handleToggleDomeView, handleToggleFullscreen, handleToggleMute, isPortrait, settingsOpen, settingsTab, winner]);

  useEffect(() => {
    if (cameraMode !== 'outside' || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      return;
    }
    let lastTrigger = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity ?? e.acceleration;
      if (!acc) return;
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      const now = performance.now();
      if (mag > 22 && now - lastTrigger > 420) {
        lastTrigger = now;
        handleShakeGlobe();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [cameraMode, handleShakeGlobe]);

  return (
    <div
      ref={appRootRef}
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#06151c] text-slate-100 select-none"
    >
      {/* Full-viewport 3D Christmas Wheel Diorama */}
      <RoletaViewport
        ref={viewportRef}
        slices={slices}
        winner={winner}
        cameraMode={cameraMode}
        qualityMode={qualityMode}
        lookSensitivity={lookSensitivity}
        uiBlocked={settingsOpen || isPortrait}
        reindeerModelStyle="procedural"
        onSpinStart={handleSpinStart}
        onSpinComplete={handleSpinComplete}
        onHubClick={() => {
          setWinner(null);
          handleSpin();
        }}
        onDismissReveal={() => setWinner(null)}
        onPointerLockChange={handlePointerLockChange}
        onTransitionChange={setIsDomeTransitioning}
        onReindeerPromptChange={setReindeerPrompt}
        onPlayerSnowballHit={handlePlayerSnowballHit}
        showFps={showFpsMeter}
        onFpsChange={setFps}
      />

      {/* Playful Edge-Only Frost & Snow Splatter when hit by an Elf's Snowball */}
      {cameraMode === 'firstPerson' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-10 overflow-hidden transition-opacity ${
            snowHitActive ? 'opacity-100 duration-100 ease-out' : 'opacity-0 duration-700 ease-in'
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_54%,rgba(224,242,254,0.28)_86%,rgba(255,255,255,0.46)_100%)]" />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full opacity-90">
            <g fill="#f8fafc" fillOpacity="0.72">
              <circle cx="8" cy="14" r="3.2" />
              <circle cx="14" cy="9" r="1.8" />
              <circle cx="5" cy="24" r="1.4" />
              <circle cx="91" cy="18" r="2.9" />
              <circle cx="84" cy="11" r="1.6" />
              <circle cx="94" cy="30" r="1.3" />
              <circle cx="11" cy="84" r="3.1" />
              <circle cx="19" cy="90" r="1.7" />
              <circle cx="88" cy="83" r="3.4" />
              <circle cx="79" cy="89" r="1.8" />
              <circle cx="93" cy="72" r="1.4" />
            </g>
          </svg>
        </div>
      )}

      {/* Mobile Landscape Visual Recommendation Overlay */}
      {isPortrait && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-6 select-none">
          <div className="flex flex-col items-center gap-6 rounded-3xl border border-amber-400/40 bg-[#0a1b24] p-7 shadow-2xl">
            <svg viewBox="0 0 120 72" fill="none" aria-hidden="true" className="h-20 w-32">
              {/* Vertical phone silhouette (faded) */}
              <rect x="10" y="10" width="26" height="48" rx="5" fill="#0f2938" stroke="#64748b" strokeWidth="2.2" />
              <circle cx="23" cy="52" r="2" fill="#64748b" />
              {/* Curved rotation arrow */}
              <path d="M42 20C50 12 64 12 72 20" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
              <path d="M67 21L73.5 21.5L72.5 15" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              {/* Horizontal phone silhouette (highlighted) */}
              <rect x="58" y="30" width="52" height="30" rx="5" fill="#163b4f" stroke="#fde047" strokeWidth="2.4" />
              <circle cx="104" cy="45" r="2.2" fill="#fde047" />
              <rect x="64" y="35" width="34" height="20" rx="2" fill="#0ea5e9" fillOpacity="0.28" />
            </svg>
            <button
              type="button"
              aria-label="Continuar"
              onClick={() => setDismissedPortraitNotice(true)}
              className="flex h-12 w-24 items-center justify-center rounded-full bg-gradient-to-r from-[#7c1616] to-[#991b1b] text-amber-100 shadow-lg border border-amber-400/50 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              <Check className="h-6 w-6 text-amber-200" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile On-Screen PUBG-Style First-Person Controls */}
      {isMobile && cameraMode === 'firstPerson' && !isDomeTransitioning && !settingsOpen && !isPortrait && (
        <>
          {/* Bottom-Left Analog Virtual Joystick (comfortable thumb rest inset) */}
          <div className="pointer-events-auto fixed bottom-[max(1.65rem,calc(env(safe-area-inset-bottom)+1.15rem))] left-[max(1.85rem,calc(env(safe-area-inset-left)+1.25rem))] z-20 select-none touch-none">
            <PubgJoystick
              compact={isCompactHeight}
              onChange={(x, y) => viewportRef.current?.setFirstPersonMoveStick(x, y)}
            />
          </div>

          {/* Bottom-Right Ergonomic Thumb Arc: Jump + Snowball Throw (+40% size) + Contextual Interact */}
          <div className="pointer-events-none fixed bottom-[max(1.5rem,calc(env(safe-area-inset-bottom)+1.05rem))] right-[max(1.85rem,calc(env(safe-area-inset-right)+1.25rem))] z-20 select-none">
            {!reindeerPrompt.telescopeActive && (
              <>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    roletaAudio.unlock();
                    viewportRef.current?.setFirstPersonKey('Space', true);
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    viewportRef.current?.setFirstPersonKey('Space', false);
                  }}
                  onPointerCancel={() => viewportRef.current?.setFirstPersonKey('Space', false)}
                  onLostPointerCapture={() => viewportRef.current?.setFirstPersonKey('Space', false)}
                  className={`pointer-events-auto absolute flex items-center justify-center rounded-full border transition-all active:scale-95 touch-none ${
                    reindeerPrompt.isFlying
                      ? 'border-sky-300/85 bg-[#0b2538]/85 text-sky-200 shadow-[0_0_18px_rgba(56,189,248,0.45)] active:bg-sky-600/80'
                      : 'border-white/40 bg-[#091821]/75 text-amber-100 shadow-lg active:border-amber-300 active:bg-[#7c1616]/90'
                  } ${
                    isCompactHeight
                      ? '-top-[44px] -left-[94px] h-[87px] w-[87px]'
                      : '-top-[52px] -left-[108px] h-[102px] w-[102px]'
                  }`}
                  aria-label="Pular ou Subir"
                >
                  <ArrowUp className={isCompactHeight ? 'h-[36px] w-[36px]' : 'h-[43px] w-[43px]'} />
                </button>

                {reindeerPrompt.isFlying && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      roletaAudio.unlock();
                      viewportRef.current?.setFirstPersonKey('KeyX', true);
                    }}
                    onPointerUp={(e) => {
                      e.preventDefault();
                      viewportRef.current?.setFirstPersonKey('KeyX', false);
                    }}
                    onPointerCancel={() => viewportRef.current?.setFirstPersonKey('KeyX', false)}
                    onLostPointerCapture={() => viewportRef.current?.setFirstPersonKey('KeyX', false)}
                    className={`pointer-events-auto absolute flex items-center justify-center rounded-full border border-sky-300/75 bg-[#0b2538]/85 text-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.35)] active:scale-95 active:bg-sky-600/80 transition-transform touch-none ${
                      isCompactHeight
                        ? 'top-[24px] -left-[156px] h-[54px] w-[54px]'
                        : 'top-[28px] -left-[180px] h-[62px] w-[62px]'
                    }`}
                    aria-label="Descer no voo"
                  >
                    <ArrowDown className={isCompactHeight ? 'h-[24px] w-[24px]' : 'h-[28px] w-[28px]'} />
                  </button>
                )}

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    roletaAudio.unlock();
                    viewportRef.current?.triggerFirstPersonThrow();
                  }}
                  className={`pointer-events-auto flex items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-br from-[#7c1616] to-[#991b1b] shadow-xl active:scale-95 transition-transform touch-none ${
                    isCompactHeight
                      ? 'h-[102px] w-[102px]'
                      : 'h-[116px] w-[116px]'
                  }`}
                  aria-label="Jogar Bola de Neve"
                >
                  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={isCompactHeight ? 'h-[56px] w-[56px]' : 'h-[67px] w-[67px]'}>
                    <SnowballSvgGlyph />
                  </svg>
                </button>
              </>
            )}

            {!reindeerPrompt.telescopeActive &&
              (reindeerPrompt.nearbyName ||
                reindeerPrompt.mountedName ||
                reindeerPrompt.pickupStationItem ||
                reindeerPrompt.petAnimalKind ||
                reindeerPrompt.aimedElf ||
                reindeerPrompt.aimedOwl ||
                reindeerPrompt.aimedSnowman ||
                reindeerPrompt.aimedTelescope ||
                reindeerPrompt.aimedBench ||
                reindeerPrompt.isSitting ||
                reindeerPrompt.aimedCampfire ||
                reindeerPrompt.isWarming) && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  roletaAudio.unlock();
                  viewportRef.current?.interactCarrotOrReindeer();
                }}
                className={`pointer-events-auto absolute right-[6px] flex items-center justify-center rounded-full bg-gradient-to-b from-[#fef08a] via-[#d97706] to-[#78350f] p-[1.5px] shadow-[0_6px_18px_rgba(0,0,0,0.68)] active:scale-95 transition-transform touch-none ${
                  isCompactHeight ? '-top-[88px] h-[68px] w-[68px]' : '-top-[98px] h-[76px] w-[76px]'
                }`}
                aria-label="Interagir"
              >
                <span className="flex h-full w-full items-center justify-center rounded-full border border-black/40 bg-gradient-to-b from-[#23160d] via-[#101c25] to-[#070f16]">
                  <MobileActionVisualIcon prompt={reindeerPrompt} />
                </span>
              </button>
            )}
          </div>
        </>
      )}

      {/* High-Contrast Festive Crosshair & Reticle (Only when controlling with locked mouse or on mobile) */}
      {cameraMode === 'firstPerson' && !isDomeTransitioning && !settingsOpen && !reindeerPrompt.telescopeActive && (isMobile || isPointerLocked) && (() => {
        const pickupMeta = reindeerPrompt.pickupStationItem
          ? FESTIVE_HAND_ITEMS.find((it) => it.id === reindeerPrompt.pickupStationItem) ?? null
          : null;
        const hasInteractiveTarget = Boolean(
          reindeerPrompt.aimedTelescope ||
          reindeerPrompt.aimedElf ||
          reindeerPrompt.aimedOwl ||
          reindeerPrompt.aimedSnowman ||
          reindeerPrompt.nearbyName ||
          reindeerPrompt.petAnimalKind ||
          reindeerPrompt.pickupStationItem ||
          reindeerPrompt.mountedName ||
          (reindeerPrompt.aimedCampfire && !reindeerPrompt.isWarming) ||
          (reindeerPrompt.aimedBench && !reindeerPrompt.isSitting)
        );

        return (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center"
          >
            <svg
              viewBox="0 0 64 64"
              className={`drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] transition-all duration-150 ${
                hasInteractiveTarget ? 'h-14 w-14 scale-105' : 'h-11 w-11 scale-100'
              }`}
              fill="none"
            >
              {reindeerPrompt.aimedTelescope ? (
                <>
                  {/* Optical telescope brass targeting ring */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#38bdf8" strokeWidth="2.4" strokeDasharray="6 3" />
                  {/* Tripod */}
                  <path d="M27 36L20 50M33 36L40 50M30 35V49" stroke="#090d16" strokeWidth="4" strokeLinecap="round" />
                  <path d="M27 36L20 50M33 36L40 50M30 35V49" stroke="#e2e8f0" strokeWidth="2.1" strokeLinecap="round" />
                  {/* Brass optical barrel */}
                  <g transform="rotate(-24 31 30)">
                    <rect x="14" y="25" width="31" height="9" rx="2.5" fill="#eab308" stroke="#090d16" strokeWidth="2.2" />
                    <rect x="39" y="24" width="8" height="11" rx="2" fill="#38bdf8" stroke="#090d16" strokeWidth="2" />
                    <rect x="11" y="27" width="5" height="5" rx="1" fill="#1e293b" stroke="#090d16" strokeWidth="1.6" />
                  </g>
                  {/* Twinkling star above objective lens */}
                  <path
                    d="M47 13L48.4 16.6L52 18L48.4 19.4L47 23L45.6 19.4L42 18L45.6 16.6Z"
                    fill="#fde047"
                    stroke="#090d16"
                    strokeWidth="1.2"
                  />
                </>
              ) : reindeerPrompt.aimedElf ? (
                <>
                  {/* Outer targeting ring */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#38bdf8" strokeWidth="2.4" strokeDasharray="6 4" />
                  {/* Comic speech bubble */}
                  <path
                    d="M17 25C17 21.7 19.7 19 23 19H41C44.3 19 47 21.7 47 25V37C47 40.3 44.3 43 41 43H31L23 50V43C19.7 43 17 40.3 17 37V25Z"
                    fill="#e0f2fe"
                    stroke="#090d16"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  {/* Festive Elf Hat perched atop speech bubble */}
                  <path
                    d="M23 20C25 13 31 9 40 10C37 14 38 17 41 20H23Z"
                    fill="#16a34a"
                    stroke="#090d16"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path d="M21 20H43" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" />
                  <circle cx="40.5" cy="10" r="2.6" fill="#fde047" stroke="#090d16" strokeWidth="1.4" />
                  {/* Dialogue dots */}
                  <circle cx="26" cy="31" r="2.3" fill="#0284c7" />
                  <circle cx="32" cy="31" r="2.3" fill="#0284c7" />
                  <circle cx="38" cy="31" r="2.3" fill="#0284c7" />
                </>
              ) : reindeerPrompt.aimedOwl ? (
                <>
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#fbbf24" strokeWidth="2.4" strokeDasharray="7 4" />
                  {/* Owl silhouette on left */}
                  <path
                    d="M14 21L18 24C21 22 25 22 28 24L32 21L31 31C31 38 27 43 23 43C19 43 15 38 15 31L14 21Z"
                    fill="#fef3c7"
                    stroke="#090d16"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                  {/* Owl eyes & beak */}
                  <circle cx="19.5" cy="29" r="3" fill="#fbbf24" stroke="#090d16" strokeWidth="1.4" />
                  <circle cx="26.5" cy="29" r="3" fill="#fbbf24" stroke="#090d16" strokeWidth="1.4" />
                  <circle cx="19.5" cy="29" r="1.2" fill="#090d16" />
                  <circle cx="26.5" cy="29" r="1.2" fill="#090d16" />
                  <path d="M21.5 32.5L23 35.5L24.5 32.5Z" fill="#f97316" stroke="#090d16" strokeWidth="1" />
                  {/* Trivia speech bubble on top-right */}
                  <path
                    d="M32 16C32 13.8 33.8 12 36 12H48C50.2 12 52 13.8 52 16V24C52 26.2 50.2 28 48 28H40L35 32V28C33.3 27.6 32 26 32 24V16Z"
                    fill="#fffbeb"
                    stroke="#090d16"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  {/* Sparkle / curiosity star inside bubble */}
                  <path
                    d="M42 15.5L43.3 18.7L46.5 20L43.3 21.3L42 24.5L40.7 21.3L37.5 20L40.7 18.7Z"
                    fill="#f59e0b"
                  />
                </>
              ) : reindeerPrompt.aimedSnowman ? (
                <>
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#67e8f9" strokeWidth="2.4" strokeDasharray="3 4" />
                  {/* Snowman head + top hat on left */}
                  <circle cx="23" cy="35" r="10.5" fill="#f0f9ff" stroke="#090d16" strokeWidth="2.2" />
                  <path d="M14 26H32" stroke="#090d16" strokeWidth="3.2" strokeLinecap="round" />
                  <rect x="17" y="17" width="12" height="8.5" rx="1.5" fill="#1e293b" stroke="#090d16" strokeWidth="1.8" />
                  <path d="M17.5 23.5H28.5" stroke="#dc2626" strokeWidth="2.4" />
                  <circle cx="20" cy="32.5" r="1.4" fill="#090d16" />
                  <circle cx="26" cy="32.5" r="1.4" fill="#090d16" />
                  {/* Carrot nose */}
                  <path d="M23 34.5L30.5 36L23 37.5Z" fill="#fb923c" stroke="#090d16" strokeWidth="1.1" strokeLinejoin="round" />
                  {/* Joke speech bubble */}
                  <path
                    d="M34 15C34 12.8 35.8 11 38 11H49C51.2 11 53 12.8 53 15V23C53 25.2 51.2 27 49 27H42L36.5 31V27C35 26.5 34 25 34 23V15Z"
                    fill="#cffafe"
                    stroke="#090d16"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  {/* Laughing arc + dots */}
                  <path d="M39.5 19.5C41 22.2 46 22.2 47.5 19.5" stroke="#0891b2" strokeWidth="2.2" strokeLinecap="round" />
                  <circle cx="40.5" cy="16.5" r="1.2" fill="#0891b2" />
                  <circle cx="46.5" cy="16.5" r="1.2" fill="#0891b2" />
                </>
              ) : reindeerPrompt.petAnimalKind ? (
                <>
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#ec4899" strokeWidth="2.4" strokeDasharray="5 3" />
                  {reindeerPrompt.petAnimalKind === 'fox' ? (
                    <>
                      {/* Fox ears & head */}
                      <path
                        d="M17 24L22 31L27 29L32 31L37 24L39 36C39 43 33 48 27 48C21 48 15 43 15 36L17 24Z"
                        fill="#f97316"
                        stroke="#090d16"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                      <path d="M17 38C20 40 23 44 27 44C31 44 34 40 37 38C36 44 32 47 27 47C22 47 18 44 17 38Z" fill="#fff7ed" />
                      <circle cx="22.5" cy="36" r="1.5" fill="#090d16" />
                      <circle cx="31.5" cy="36" r="1.5" fill="#090d16" />
                      <circle cx="27" cy="41.5" r="2" fill="#090d16" />
                    </>
                  ) : (
                    <>
                      {/* Bunny tall ears & head */}
                      <ellipse cx="22" cy="24" rx="3.8" ry="9.5" transform="rotate(-10 22 24)" fill="#f8fafc" stroke="#090d16" strokeWidth="2.1" />
                      <ellipse cx="32" cy="24" rx="3.8" ry="9.5" transform="rotate(10 32 24)" fill="#f8fafc" stroke="#090d16" strokeWidth="2.1" />
                      <ellipse cx="22" cy="24.5" rx="1.6" ry="5.5" transform="rotate(-10 22 24.5)" fill="#fda4af" />
                      <ellipse cx="32" cy="24.5" rx="1.6" ry="5.5" transform="rotate(10 32 24.5)" fill="#fda4af" />
                      <ellipse cx="27" cy="39" rx="10.5" ry="9" fill="#f8fafc" stroke="#090d16" strokeWidth="2.2" />
                      <circle cx="23" cy="37" r="1.5" fill="#090d16" />
                      <circle cx="31" cy="37" r="1.5" fill="#090d16" />
                      <path d="M25.5 40.5L27 42.3L28.5 40.5Z" fill="#fb7185" />
                    </>
                  )}
                  {/* Petting hand + floating heart */}
                  <path
                    d="M35 16C37 14 41 14 44 16L49 20C50.5 21.2 49.5 23.8 47.5 23.4L42 21.8L38 23.5C36 24.2 34 22.5 34.5 20.4L35 16Z"
                    fill="#fde68a"
                    stroke="#090d16"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M45 36.5C45 36.5 39 32.8 39 29C39 26.8 40.8 25.4 42.6 25.4C43.8 25.4 44.7 26.1 45 27C45.3 26.1 46.2 25.4 47.4 25.4C49.2 25.4 51 26.8 51 29C51 32.8 45 36.5 45 36.5Z"
                    fill="#f43f5e"
                    stroke="#090d16"
                    strokeWidth="1.8"
                  />
                </>
              ) : reindeerPrompt.pickupStationItem && pickupMeta ? (
                <>
                  {/* Hand picking up a village food or gift */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke={pickupMeta.accentHex} strokeWidth="2.4" />
                  <VillageItemSvgGlyph item={reindeerPrompt.pickupStationItem} offsetX={1} offsetY={-1} scale={0.95} />
                  {/* Hand cupping the item */}
                  <path
                    d="M15 39C17.5 34.5 23 34 26 37.5L32 34.5C34 33.5 36 35.8 34.2 37.8L29.5 43C27 45.8 23.2 47.2 19.2 46.6L14 45.8L15 39Z"
                    fill="#fde68a"
                    stroke="#090d16"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                </>
              ) : reindeerPrompt.nearbyName && reindeerPrompt.heldItem !== 'snowball' ? (
                <>
                  {/* Reindeer head being offered the carried item */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    stroke={
                      FESTIVE_HAND_ITEMS.find((it) => it.id === reindeerPrompt.heldItem)?.accentHex ?? '#fb923c'
                    }
                    strokeWidth="2.4"
                  />
                  {/* Antlers */}
                  <path
                    d="M19 23L14 14M16.5 18.5L21 15.5M29 23L34 14M31.5 18.5L27 15.5"
                    stroke="#fef3c7"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  {/* Reindeer face */}
                  <ellipse cx="24" cy="34" rx="9.5" ry="10.5" fill="#b45309" stroke="#090d16" strokeWidth="2.2" />
                  <ellipse cx="24" cy="39.5" rx="6" ry="4.5" fill="#fde68a" />
                  <circle cx="20.5" cy="31" r="1.5" fill="#090d16" />
                  <circle cx="27.5" cy="31" r="1.5" fill="#090d16" />
                  <circle cx="24" cy="38.5" r="2.3" fill="#dc2626" stroke="#090d16" strokeWidth="1.1" />
                  <VillageItemSvgGlyph
                    item={reindeerPrompt.heldItem as VillagePickupItem}
                    offsetX={23}
                    offsetY={16}
                    scale={0.62}
                  />
                </>
              ) : reindeerPrompt.mountedName ? (
                <>
                  {/* Reindeer antlers + downward dismount arrow */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#38bdf8" strokeWidth="2.4" strokeDasharray="6 3" />
                  <path
                    d="M22 25L16 14M19 19.5L24 16M42 25L48 14M45 19.5L40 16"
                    stroke="#fef3c7"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <ellipse cx="32" cy="27" rx="10" ry="7" fill="#b45309" stroke="#090d16" strokeWidth="2.2" />
                  {/* Downward dismount arrow */}
                  <path
                    d="M32 34V47M24 41L32 49L40 41"
                    stroke="#090d16"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M32 34V47M24 41L32 49L40 41"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : reindeerPrompt.nearbyName ? (
                <>
                  {/* Reindeer head + upward mount arrow */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#10b981" strokeWidth="2.4" />
                  <path
                    d="M23 23L18 14M20.5 18.5L25 15.5M41 23L46 14M43.5 18.5L39 15.5"
                    stroke="#fef3c7"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <ellipse cx="32" cy="30" rx="10" ry="8.5" fill="#b45309" stroke="#090d16" strokeWidth="2.2" />
                  <circle cx="28" cy="28" r="1.5" fill="#090d16" />
                  <circle cx="36" cy="28" r="1.5" fill="#090d16" />
                  <circle cx="32" cy="33.5" r="2.2" fill="#dc2626" stroke="#090d16" strokeWidth="1" />
                  {/* Upward mount chevron */}
                  <path
                    d="M23 48L32 39L41 48"
                    stroke="#090d16"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M23 48L32 39L41 48"
                    stroke="#34d399"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : reindeerPrompt.aimedCampfire && !reindeerPrompt.isWarming ? (
                <>
                  {/* Campfire orange targeting ring + glowing hearth flame */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#f97316" strokeWidth="2.5" strokeDasharray="6 3" />
                  <path
                    d="M32 14C36.6 19.6 41 24.4 41 30.8C41 36.2 37 40.5 32 40.5C27 40.5 23 36.2 23 30.8C23 26.8 25.1 23.4 27.6 20.4C28.2 23.2 29.8 24.8 31.2 25.2C30.8 21.2 31.3 17.5 32 14Z"
                    fill="#fb923c"
                    stroke="#090d16"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M32 25.2C34.5 28 36 30.2 36 33C36 35.4 34.2 37.3 32 37.3C29.8 37.3 28 35.4 28 33C28 30.8 29.3 28.4 32 25.2Z"
                    fill="#fde047"
                  />
                  {/* Crossed firewood logs */}
                  <path
                    d="M20 46.5L44 41.5M20 41.5L44 46.5"
                    stroke="#090d16"
                    strokeWidth="5.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M20 46.5L44 41.5M20 41.5L44 46.5"
                    stroke="#b45309"
                    strokeWidth="3.1"
                    strokeLinecap="round"
                  />
                </>
              ) : reindeerPrompt.aimedBench && !reindeerPrompt.isSitting ? (
                <>
                  {/* Festive bench targeting ring + wooden seat icon */}
                  <circle cx="32" cy="32" r="26" stroke="#090d16" strokeOpacity="0.88" strokeWidth="4.5" />
                  <circle cx="32" cy="32" r="26" stroke="#fbbf24" strokeWidth="2.4" strokeDasharray="5 3" />
                  {/* Backrest + slats */}
                  <rect x="18" y="21" width="28" height="6.5" rx="1.6" fill="#d97706" stroke="#090d16" strokeWidth="2" />
                  <rect x="16" y="31.5" width="32" height="5.5" rx="1.5" fill="#f59e0b" stroke="#090d16" strokeWidth="2" />
                  {/* Cast-iron bench legs */}
                  <path
                    d="M20 27.5V31.5M44 27.5V31.5M20 37V44M44 37V44"
                    stroke="#e2e8f0"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  {/* Downward sit chevron */}
                  <path
                    d="M27 45.5L32 50L37 45.5"
                    stroke="#090d16"
                    strokeWidth="4.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M27 45.5L32 50L37 45.5"
                    stroke="#fde047"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              ) : (
                <>
                  {/* Dark outer contour for instant legibility on bright snow & golden lights */}
                  <circle
                    cx="32"
                    cy="32"
                    r="18"
                    stroke="#090d16"
                    strokeOpacity="0.88"
                    strokeWidth="4.6"
                  />
                  <path
                    d="M32 6V16 M32 48V58 M6 32H16 M48 32H58"
                    stroke="#090d16"
                    strokeOpacity="0.92"
                    strokeWidth="5.2"
                    strokeLinecap="round"
                  />
                  <circle cx="32" cy="32" r="4.4" fill="#090d16" fillOpacity="0.92" />

                  {/* Bright festive gold & ivory core */}
                  <circle
                    cx="32"
                    cy="32"
                    r="18"
                    stroke="#fde047"
                    strokeOpacity="0.95"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M32 6V16 M32 48V58 M6 32H16 M48 32H58"
                    stroke="#fffbeb"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <circle cx="32" cy="32" r="2.6" fill="#fde047" />
                  <circle cx="32" cy="32" r="1.3" fill="#ffffff" />
                </>
              )}
            </svg>
            {!isMobile && isPointerLocked && hasInteractiveTarget && (
              <div className="mt-2.5">
                <RightMouseVisualPrompt />
              </div>
            )}
          </div>
        );
      })()}

      {/* Desktop Flight Hover Visual Indicator (Zero text) */}
      {!isMobile &&
        cameraMode === 'firstPerson' &&
        !isDomeTransitioning &&
        !settingsOpen &&
        !winner &&
        !reindeerPrompt.telescopeActive &&
        !reindeerPrompt.visualToast &&
        !reindeerPrompt.isWarming &&
        !reindeerPrompt.isSitting &&
        reindeerPrompt.isFlying && (
          <div className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4 bottom-6">
            <div className="flex items-center gap-1.5 rounded-full border border-sky-300/45 bg-[#070f16]/90 px-3 py-1.5 shadow-[0_6px_20px_rgba(2,132,199,0.28)]">
              <Feather className="h-4 w-4 text-sky-300" />
              <ArrowUp className="h-3.5 w-3.5 text-sky-200/80" />
              <ArrowDown className="h-3.5 w-3.5 text-sky-200/80" />
            </div>
          </div>
        )}

      {/* Desktop Seated / Hearth-Warming Visual Exit Cue (Zero text) */}
      {!isMobile &&
        cameraMode === 'firstPerson' &&
        !isDomeTransitioning &&
        !settingsOpen &&
        !winner &&
        !reindeerPrompt.telescopeActive &&
        !reindeerPrompt.visualToast &&
        (reindeerPrompt.isWarming || reindeerPrompt.isSitting) && (
          <div className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4 bottom-6">
            <div className="flex items-center gap-2 rounded-full border border-amber-300/40 bg-[#070f16]/90 px-3 py-1 shadow-lg">
              <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-6 w-6">
                <ActorTargetSvgGlyph
                  kind={reindeerPrompt.isWarming || reindeerPrompt.aimedCampfire ? 'campfire' : 'bench'}
                />
              </svg>
              {reindeerPrompt.isSitting && !reindeerPrompt.isWarming && reindeerPrompt.aimedCampfire ? (
                <RightMouseIndicator className="h-6 w-6" />
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4 text-sky-300">
                    <path d="M12 19V5M6 11L12 5L18 11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <RightMouseIndicator className="h-5 w-5" />
                </>
              )}
            </div>
          </div>
        )}

      {/* Desktop Unlocked Hover Right-Click Visual Indicator (Zero text) */}
      {!isMobile &&
        cameraMode === 'firstPerson' &&
        !isDomeTransitioning &&
        !isPointerLocked &&
        !settingsOpen &&
        !winner &&
        !reindeerPrompt.telescopeActive &&
        reindeerPrompt.hoverTarget && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[10.5rem] z-30 flex flex-col items-center gap-1.5 px-4">
            <HoverTargetVisualBadge target={reindeerPrompt.hoverTarget} />
            <RightMouseVisualPrompt />
          </div>
        )}

      {/* Optical Eyepiece Viewfinder Overlay when using the Observatory Telescope */}
      {cameraMode === 'firstPerson' &&
        !isDomeTransitioning &&
        !settingsOpen &&
        !isPortrait &&
        !winner &&
        reindeerPrompt.telescopeActive && (() => {
          const teleZoomVal = reindeerPrompt.telescopeZoom ?? 8;
          const teleZoomNorm = Math.max(0, Math.min(1, (teleZoomVal - 4) / 12));
          const zoomPulse = reindeerPrompt.telescopeZoomPulse ?? 0;
          const ringRotateDeg = (teleZoomVal - 4) * 20;
          const irisScale = 0.88 + (1 - teleZoomNorm) * 0.12 - zoomPulse * 0.045;

          return (
          <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
            {/* Optical dark aperture vignette + subtle lens zoom shimmer (pure radial gradient, zero backdrop-blur) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 transition-opacity duration-150"
              style={{
                background:
                  'radial-gradient(circle min(92vw, 92vh) at 50% 50%, transparent 80%, rgba(7,15,24,0.68) 88%, rgba(2,6,11,0.96) 95%, #020408 100%)',
              }}
            />

            {zoomPulse > 0.02 && (
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  opacity: Math.min(0.65, zoomPulse * 0.65),
                  background:
                    'radial-gradient(circle min(92vw, 92vh) at 50% 50%, transparent 74%, rgba(56,189,248,0.22) 85%, rgba(251,191,36,0.18) 92%, transparent 98%)',
                }}
              />
            )}

            {/* Animated precision brass micrometer & celestial-cyan focus iris reticle */}
            <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
              <svg
                viewBox="0 0 200 200"
                aria-hidden="true"
                className="h-[min(168vw,168vh)] w-[min(168vw,168vh)] shrink-0 max-w-none max-h-none opacity-92"
                fill="none"
              >
                {/* Rotating calibrated brass focus dial ring */}
                <g
                  style={{
                    transform: `rotate(${ringRotateDeg}deg)`,
                    transformOrigin: '100px 100px',
                    transition: 'transform 120ms ease-out',
                  }}
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="88"
                    stroke="#fbbf24"
                    strokeOpacity={0.42 + zoomPulse * 0.35}
                    strokeWidth="0.9"
                    strokeDasharray="1.5 6.18"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="86"
                    stroke="#fbbf24"
                    strokeOpacity={0.48 + zoomPulse * 0.32}
                    strokeWidth="0.8"
                  />
                </g>

                {/* Breathing optical iris focus ring responding to magnification & zoom impulse */}
                <g
                  style={{
                    transform: `scale(${irisScale}) rotate(${-ringRotateDeg * 0.55}deg)`,
                    transformOrigin: '100px 100px',
                    transition: 'transform 140ms ease-out',
                  }}
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="82"
                    stroke="#38bdf8"
                    strokeOpacity={0.28 + zoomPulse * 0.45}
                    strokeWidth={0.55 + zoomPulse * 0.4}
                    strokeDasharray="3 5"
                  />
                  <path
                    d="M 42 54 A 72 72 0 0 1 68 34 M 158 54 A 72 72 0 0 0 132 34 M 42 146 A 72 72 0 0 0 68 166 M 158 146 A 72 72 0 0 1 132 166"
                    stroke="#fde68a"
                    strokeOpacity={0.25 + zoomPulse * 0.5}
                    strokeWidth="0.7"
                    strokeLinecap="round"
                  />
                </g>

                {/* Fine horizon & meridian tick hairlines leaving center 100% open */}
                <path
                  d="M14 100 H36 M164 100 H186 M100 14 V36 M100 164 V186"
                  stroke="#fde68a"
                  strokeOpacity="0.45"
                  strokeWidth="0.65"
                  strokeLinecap="round"
                />
                <path
                  d="M100 20 V24 M100 176 V180 M20 100 H24 M176 100 H180"
                  stroke="#38bdf8"
                  strokeOpacity="0.65"
                  strokeWidth="0.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Bottom symbolic exit control (mirrors telescope entry symbol, no text label) */}
            <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-2.5 px-4">
              <button
                type="button"
                aria-label="Sair do telescópio"
                onClick={() => {
                  roletaAudio.playUiClick();
                  viewportRef.current?.exitTelescope();
                }}
                className={`group pointer-events-auto flex items-center justify-center rounded-full bg-gradient-to-b from-[#fef08a] via-[#d97706] to-[#78350f] p-[1.5px] shadow-[0_10px_28px_rgba(0,0,0,0.85)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
                  isMobile ? 'h-14 w-14' : ''
                }`}
              >
                <span
                  className={`relative flex items-center justify-center gap-2.5 overflow-hidden rounded-full border border-black/45 bg-gradient-to-b from-[#23160d]/95 via-[#101c25]/95 to-[#070f16]/96 shadow-[inset_0_1px_0_rgba(254,240,138,0.22)] ${
                    isMobile ? 'h-full w-full' : 'px-3.5 py-1.5'
                  }`}
                >
                  {!isMobile && <RightMouseIndicator className="h-6 w-6" />}
                  <TelescopeExitIcon className={isMobile ? 'h-9 w-9' : 'h-9 w-9'} />
                  {!isMobile && (
                    <kbd className="hidden sm:inline-block rounded border border-amber-300/40 bg-[#06141c] px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                      Esc
                    </kbd>
                  )}
                </span>
              </button>
            </div>
          </div>
          );
        })()}

      {/* Contextual Visual Feed & Gift Toasts (100% iconographic) */}
      {cameraMode === 'firstPerson' &&
        !isDomeTransitioning &&
        !settingsOpen &&
        !isPortrait &&
        !winner &&
        !reindeerPrompt.telescopeActive &&
        reindeerPrompt.visualToast && (
          <div
            className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4 transition-all duration-300 ease-out ${
              isMobile
                ? 'top-[4.85rem]'
                : !isPointerLocked
                  ? reindeerPrompt.hoverTarget
                    ? 'bottom-[15.25rem]'
                    : 'bottom-[6.25rem]'
                  : 'bottom-6'
            }`}
          >
            <VisualToastPill toast={reindeerPrompt.visualToast} />
          </div>
        )}

      {/* Desktop Click-To-Control Visual Pill (Zero text) */}
      {!isMobile && cameraMode === 'firstPerson' && !isDomeTransitioning && !isPointerLocked && !settingsOpen && !winner && !reindeerPrompt.telescopeActive && (
        <div className="pointer-events-none fixed inset-x-0 bottom-8 z-30 flex justify-center px-4">
          <button
            type="button"
            aria-label="Controlar câmera e personagem"
            onClick={() => viewportRef.current?.requestPointerLock()}
            className="pointer-events-auto"
          >
            <LeftMouseLookPrompt />
          </button>
        </div>
      )}

      {/* Top-Right Sculpted Walnut & Burnished-Brass Snow-Globe Medallions (+ Top-Left FPS Meter) */}
      <header
        className={`pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center ${
          showFpsMeter ? 'justify-between' : 'justify-end'
        } ${
          isMobile
            ? 'px-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] pt-[max(0.75rem,env(safe-area-inset-top))] pb-2'
            : 'px-6 pt-4 pb-2'
        }`}
      >
        {showFpsMeter && (
          <div
            aria-label={`Taxa de quadros: ${fps} FPS`}
            className={`pointer-events-none flex items-center gap-2 rounded-full border border-amber-300/40 bg-gradient-to-b from-[#1f130c]/92 via-[#0e1b24]/94 to-[#070f16]/96 shadow-[0_8px_22px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(254,240,138,0.22)] shrink-0 ${
              isMobile ? 'px-2.5 py-1' : 'px-3 py-1.5'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                fps >= 50
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : fps >= 30
                    ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                    : 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]'
              }`}
            />
            <span
              className={`font-mono font-bold tabular-nums leading-none ${
                isMobile ? 'text-xs' : 'text-[13px]'
              } ${
                fps >= 50
                  ? 'text-emerald-200'
                  : fps >= 30
                    ? 'text-amber-200'
                    : 'text-rose-200'
              }`}
            >
              {fps}
            </span>
            <span className="font-mono text-[10px] font-semibold tracking-wider text-amber-200/75 leading-none">
              FPS
            </span>
          </div>
        )}

        <div
          className={`pointer-events-auto relative flex items-center rounded-full border border-amber-300/40 bg-gradient-to-b from-[#1f130c]/95 via-[#0e1b24]/96 to-[#070f16]/98 shadow-[0_14px_34px_rgba(0,0,0,0.72),0_0_0_1px_rgba(120,53,15,0.45),inset_0_1px_0_rgba(254,240,138,0.28)] shrink-0 ${
            isMobile ? 'gap-1.5 px-1.5 pt-1 pb-2' : 'gap-2 px-2.5 pt-1.5 pb-2.5'
          }`}
        >
          {/* Enter / Exit Snow Globe Dome (Q) */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleDomeView();
            }}
            aria-label={
              cameraMode === 'outside'
                ? 'Entrar dentro do globo de neve (Q)'
                : 'Sair para fora do globo de neve (Q)'
            }
            className={`group relative rounded-full p-[1.5px] shadow-[0_6px_16px_rgba(0,0,0,0.58)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
              isMobile ? 'h-[38px] w-[38px]' : 'h-[48px] w-[48px]'
            } ${
              cameraMode === 'outside'
                ? 'bg-gradient-to-b from-[#fef08a] via-[#d97706] to-[#78350f]'
                : 'bg-gradient-to-b from-[#fde68a] via-[#10b981]/80 to-[#064e3b]'
            }`}
          >
            <span
              className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/40 ${
                cameraMode === 'outside'
                  ? 'bg-gradient-to-b from-[#9c1d25] via-[#711218] to-[#42080c] shadow-[inset_0_2px_5px_rgba(254,240,138,0.25),inset_0_-4px_8px_rgba(0,0,0,0.55)]'
                  : 'bg-gradient-to-b from-[#165e43] via-[#0d3f2d] to-[#062217] shadow-[inset_0_2px_5px_rgba(167,243,208,0.25),inset_0_-4px_8px_rgba(0,0,0,0.55)]'
              }`}
            >
              {/* Convex snow-globe glass dome reflection */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[42%] rounded-full bg-gradient-to-b from-white/25 to-transparent"
              />
              <SnowGlobePortalIcon
                mode={cameraMode}
                className={`relative z-[1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] ${
                  isMobile ? 'h-[22px] w-[22px] -translate-y-[1px]' : 'h-[27px] w-[27px] -translate-y-[1px]'
                }`}
              />
            </span>
            <kbd
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 inline-flex items-center justify-center rounded-[5px] border border-amber-300/65 bg-gradient-to-b from-[#3c2610] via-[#221508] to-[#120b04] font-mono font-bold leading-none text-amber-100 shadow-[0_2px_5px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(254,240,138,0.3)] ${
                isMobile
                  ? '-bottom-[5px] h-[13px] min-w-[16px] px-1 text-[8.5px]'
                  : '-bottom-[6px] h-[15px] min-w-[19px] px-1.5 text-[9.5px]'
              }`}
            >
              Q
            </kbd>
          </button>

          {/* Shake Snow Globe (F) */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleShakeGlobe();
            }}
            aria-label="Chacoalhar o globo de neve (F)"
            className={`group relative rounded-full p-[1.5px] shadow-[0_5px_14px_rgba(0,0,0,0.52)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
              isMobile ? 'h-[36px] w-[36px]' : 'h-[45px] w-[45px]'
            } ${
              globeShakeActive
                ? 'bg-gradient-to-b from-[#fef9c3] via-[#f59e0b] to-[#92400e]'
                : 'bg-gradient-to-b from-[#fde68a]/80 via-[#b45309]/55 to-[#451a03]/85 hover:from-[#fef08a] hover:via-[#d97706]/75'
            }`}
          >
            <span
              className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/40 ${
                globeShakeActive
                  ? 'bg-gradient-to-b from-[#1e4b62] via-[#103040] to-[#081c26] shadow-[inset_0_2px_5px_rgba(254,240,138,0.28),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
                  : 'bg-gradient-to-b from-[#163445] via-[#0c212e] to-[#06131b] shadow-[inset_0_2px_4px_rgba(255,255,255,0.14),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[40%] rounded-full bg-gradient-to-b from-white/18 to-transparent"
              />
              <HeirloomShakeGlobeIcon
                shaking={globeShakeActive}
                className={`relative z-[1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] ${
                  isMobile ? 'h-[20px] w-[20px] -translate-y-[0.5px]' : 'h-[24px] w-[24px] -translate-y-[0.5px]'
                }`}
              />
            </span>
            <kbd
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 inline-flex items-center justify-center rounded-[5px] border border-amber-300/55 bg-gradient-to-b from-[#332210] via-[#1c1207] to-[#100a03] font-mono font-bold leading-none text-amber-100 shadow-[0_2px_5px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(254,240,138,0.24)] ${
                isMobile
                  ? '-bottom-[5px] h-[13px] min-w-[16px] px-1 text-[8.5px]'
                  : '-bottom-[6px] h-[15px] min-w-[19px] px-1.5 text-[9.5px]'
              }`}
            >
              F
            </kbd>
          </button>

          <span
            aria-hidden="true"
            className={`w-px bg-gradient-to-b from-transparent via-amber-300/30 to-transparent ${
              isMobile ? 'h-5' : 'h-6'
            }`}
          />

          {/* Mute / Unmute Audio (M) + Scroll Wheel Volume */}
          <div className="relative flex items-center">
            <button
              ref={volumeButtonRef}
              type="button"
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setIsVolumeHovered(true);
              }}
              onPointerLeave={() => setIsVolumeHovered(false)}
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              aria-label={
                muted
                  ? 'Ativar áudio (M) — role o mouse para ajustar o volume'
                  : `Volume em ${Math.round(volume * 100)}% (M) — clique para silenciar ou role o mouse para ajustar`
              }
              className={`group relative rounded-full p-[1.5px] shadow-[0_5px_14px_rgba(0,0,0,0.52)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
                isMobile ? 'h-[36px] w-[36px]' : 'h-[45px] w-[45px]'
              } ${
                muted
                  ? 'bg-gradient-to-b from-rose-300/75 via-rose-500/45 to-rose-950/80'
                  : 'bg-gradient-to-b from-[#fde68a]/75 via-[#b45309]/55 to-[#451a03]/85 hover:from-[#fef08a] hover:via-[#d97706]/75'
              }`}
            >
              <span
                className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/40 ${
                  muted
                    ? 'bg-gradient-to-b from-[#45151d] via-[#2b0c11] to-[#170609] shadow-[inset_0_2px_4px_rgba(251,113,133,0.18),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
                    : 'bg-gradient-to-b from-[#163445] via-[#0c212e] to-[#06131b] shadow-[inset_0_2px_4px_rgba(255,255,255,0.14),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[40%] rounded-full bg-gradient-to-b from-white/18 to-transparent"
                />
                <HeirloomAudioIcon
                  muted={muted}
                  volume={volume}
                  className={`relative z-[1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] ${
                    isMobile ? 'h-[19px] w-[19px]' : 'h-[23px] w-[23px]'
                  }`}
                />
              </span>
              <kbd
                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 inline-flex items-center justify-center rounded-[5px] border font-mono font-bold leading-none shadow-[0_2px_5px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.2)] ${
                  isMobile
                    ? '-bottom-[5px] h-[13px] min-w-[16px] px-1 text-[8.5px]'
                    : '-bottom-[6px] h-[15px] min-w-[19px] px-1.5 text-[9.5px]'
                } ${
                  muted
                    ? 'border-rose-300/55 bg-gradient-to-b from-[#45141c] to-[#1e070b] text-rose-100'
                    : 'border-amber-300/55 bg-gradient-to-b from-[#332210] via-[#1c1207] to-[#100a03] text-amber-100'
                }`}
              >
                M
              </kbd>
            </button>

            {(isVolumeHovered || volumeScrollHudOpen) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-full z-20 mt-3 -translate-x-1/2 flex items-center gap-2 rounded-full border border-amber-300/45 bg-gradient-to-b from-[#23150c]/96 via-[#101e28]/96 to-[#070f16]/98 px-2.5 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(254,240,138,0.25)] whitespace-nowrap"
              >
                <div className="h-1.5 w-14 overflow-hidden rounded-full bg-black/55 ring-1 ring-amber-200/20">
                  <div
                    className={`h-full rounded-full transition-all duration-75 ${
                      muted || volume <= 0.001
                        ? 'bg-rose-400/80'
                        : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-200'
                    }`}
                    style={{ width: `${muted ? 0 : Math.round(volume * 100)}%` }}
                  />
                </div>
                <span
                  className={`min-w-[2.2rem] text-right font-mono text-[11px] font-bold tabular-nums leading-none ${
                    muted || volume <= 0.001 ? 'text-rose-200' : 'text-amber-100'
                  }`}
                >
                  {muted ? '0%' : `${Math.round(volume * 100)}%`}
                </span>
              </div>
            )}
          </div>

          {/* Toggle Fullscreen (E) */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              handleToggleFullscreen();
            }}
            aria-label={isFullscreen ? 'Sair da tela cheia (E)' : 'Tela cheia (E)'}
            className={`group relative rounded-full p-[1.5px] shadow-[0_5px_14px_rgba(0,0,0,0.52)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
              isMobile ? 'h-[36px] w-[36px]' : 'h-[45px] w-[45px]'
            } ${
              isFullscreen
                ? 'bg-gradient-to-b from-[#fef08a] via-[#eab308] to-[#78350f]'
                : 'bg-gradient-to-b from-[#fde68a]/75 via-[#b45309]/55 to-[#451a03]/85 hover:from-[#fef08a] hover:via-[#d97706]/75'
            }`}
          >
            <span
              className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/40 ${
                isFullscreen
                  ? 'bg-gradient-to-b from-[#1e4659] via-[#102d3b] to-[#081a24] shadow-[inset_0_2px_5px_rgba(254,240,138,0.28),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
                  : 'bg-gradient-to-b from-[#163445] via-[#0c212e] to-[#06131b] shadow-[inset_0_2px_4px_rgba(255,255,255,0.14),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[40%] rounded-full bg-gradient-to-b from-white/18 to-transparent"
              />
              <HeirloomFullscreenIcon
                isFullscreen={isFullscreen}
                className={`relative z-[1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] ${
                  isMobile ? 'h-[19px] w-[19px]' : 'h-[23px] w-[23px]'
                }`}
              />
            </span>
            <kbd
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 inline-flex items-center justify-center rounded-[5px] border border-amber-300/55 bg-gradient-to-b from-[#332210] via-[#1c1207] to-[#100a03] font-mono font-bold leading-none text-amber-100 shadow-[0_2px_5px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(254,240,138,0.24)] ${
                isMobile
                  ? '-bottom-[5px] h-[13px] min-w-[16px] px-1 text-[8.5px]'
                  : '-bottom-[6px] h-[15px] min-w-[19px] px-1.5 text-[9.5px]'
              }`}
            >
              E
            </kbd>
          </button>

          {/* Settings (C) */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              roletaAudio.playUiClick();
              if (document.pointerLockElement) {
                document.exitPointerLock?.();
              }
              setSettingsOpen(true);
            }}
            aria-label="Configurações (C)"
            className={`group relative rounded-full p-[1.5px] shadow-[0_5px_14px_rgba(0,0,0,0.52)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer ${
              isMobile ? 'h-[36px] w-[36px]' : 'h-[45px] w-[45px]'
            } ${
              settingsOpen
                ? 'bg-gradient-to-b from-[#fef08a] via-[#eab308] to-[#78350f]'
                : 'bg-gradient-to-b from-[#fde68a]/75 via-[#b45309]/55 to-[#451a03]/85 hover:from-[#fef08a] hover:via-[#d97706]/75'
            }`}
          >
            <span
              className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/40 ${
                settingsOpen
                  ? 'bg-gradient-to-b from-[#234b5e] via-[#133140] to-[#091c26] shadow-[inset_0_2px_5px_rgba(254,240,138,0.28),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
                  : 'bg-gradient-to-b from-[#163445] via-[#0c212e] to-[#06131b] shadow-[inset_0_2px_4px_rgba(255,255,255,0.14),inset_0_-3px_7px_rgba(0,0,0,0.55)]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[40%] rounded-full bg-gradient-to-b from-white/18 to-transparent"
              />
              <HeirloomSettingsIcon
                className={`relative z-[1] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] ${
                  isMobile ? 'h-[19px] w-[19px]' : 'h-[23px] w-[23px]'
                }`}
              />
            </span>
            <kbd
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 inline-flex items-center justify-center rounded-[5px] border border-amber-300/55 bg-gradient-to-b from-[#332210] via-[#1c1207] to-[#100a03] font-mono font-bold leading-none text-amber-100 shadow-[0_2px_5px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(254,240,138,0.24)] ${
                isMobile
                  ? '-bottom-[5px] h-[13px] min-w-[16px] px-1 text-[8.5px]'
                  : '-bottom-[6px] h-[15px] min-w-[19px] px-1.5 text-[9.5px]'
              }`}
            >
              C
            </kbd>
          </button>

          {SHOW_MODELS_STUDIO_LINKS && onNavigateToModels && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                roletaAudio.playUiClick();
                if (document.pointerLockElement) {
                  document.exitPointerLock?.();
                }
                onNavigateToModels();
              }}
              aria-label="Abrir Estúdio de Modelos (/modelos)"
              title="Testar Modelos 3D (/modelos)"
              className={`group relative rounded-full p-[1.5px] shadow-[0_5px_14px_rgba(0,0,0,0.52)] transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer bg-gradient-to-b from-[#fde68a]/75 via-[#b45309]/55 to-[#451a03]/85 hover:from-[#fef08a] hover:via-[#d97706]/75 ${
                isMobile ? 'h-[36px] w-[36px]' : 'h-[45px] w-[45px]'
              }`}
            >
              <span className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black/40 bg-gradient-to-b from-[#163445] via-[#0c212e] to-[#06131b] shadow-[inset_0_2px_4px_rgba(255,255,255,0.14),inset_0_-3px_7px_rgba(0,0,0,0.55)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[40%] rounded-full bg-gradient-to-b from-white/18 to-transparent"
                />
                <Box
                  className={`relative z-[1] text-amber-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)] ${
                    isMobile ? 'h-[17px] w-[17px]' : 'h-[20px] w-[20px]'
                  }`}
                />
              </span>
              <kbd
                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 inline-flex items-center justify-center rounded-[5px] border border-amber-300/55 bg-gradient-to-b from-[#332210] via-[#1c1207] to-[#100a03] font-mono font-bold leading-none text-amber-100 shadow-[0_2px_5px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(254,240,138,0.24)] ${
                  isMobile
                    ? '-bottom-[5px] h-[13px] min-w-[16px] px-1 text-[8px]'
                    : '-bottom-[6px] h-[15px] min-w-[19px] px-1.5 text-[9px]'
                }`}
              >
                3D
              </kbd>
            </button>
          )}
        </div>
      </header>

      {/* Result Reveal Modal */}
      <RevealModal
        winner={winner}
        onClose={() => setWinner(null)}
        onSpinAgain={handleSpin}
      />

      {/* Settings Menu (Itens da Roleta) */}
      <SettingsModal
        open={settingsOpen}
        cameraMode={cameraMode}
        onToggleDomeView={handleToggleDomeView}
        qualityMode={qualityMode}
        recommendedQuality={recommendedQuality}
        onChangeQualityMode={setQualityMode}
        showFpsMeter={showFpsMeter}
        currentFps={fps}
        onToggleFpsMeter={handleToggleFpsMeter}
        volume={volume}
        muted={muted}
        onChangeVolume={handleChangeVolume}
        lookSensitivity={lookSensitivity}
        onChangeLookSensitivity={setLookSensitivity}
        musicMuted={musicMuted}
        onToggleMusic={handleToggleMusic}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        slices={slices}
        removeSortedItem={removeSortedItem}
        activeTab={settingsTab}
        onChangeTab={setSettingsTab}
        onClose={handleCloseSettings}
        onUpdateSlices={setSlices}
        onRestoreDefaults={() => setSlices(DEFAULT_WHEEL_SLICES)}
        onToggleRemoveSortedItem={setRemoveSortedItem}
        onOpenModelsPage={SHOW_MODELS_STUDIO_LINKS ? onNavigateToModels : undefined}
      />
    </div>
  );
}
