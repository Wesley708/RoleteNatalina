import * as THREE from 'three';
import type { SharedSceneMaterials } from './roletaCharacters';

export const TELESCOPE_VILLAGE_POS = { x: -6.4, z: 15.2 };
export const B612_PLANET_POS = new THREE.Vector3(122, 82, -74);
export const TELESCOPE_MAX_YAW_OFFSET = 0.22; // ~ ±12.6° restricted horizontal range
export const TELESCOPE_MAX_PITCH_OFFSET = 0.15; // ~ ±8.6° restricted vertical range
export const TELESCOPE_MIN_ZOOM = 4.0;
export const TELESCOPE_MAX_ZOOM = 16.0;
export const TELESCOPE_DEFAULT_ZOOM = 8.0;

export interface TelescopeZoomFxRig {
  group: THREE.Group;
  update: (dt: number, pulse: number, direction: number, teleBlend: number) => void;
  dispose: () => void;
}

export function createTelescopeZoomFxRig(): TelescopeZoomFxRig {
  const group = new THREE.Group();
  group.name = 'Luneta_Zoom_Warp_FX';
  group.visible = false;

  // Soft glowing circular bokeh texture
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(254, 240, 138, 0.85)');
    grad.addColorStop(0.7, 'rgba(125, 211, 252, 0.35)');
    grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const count = 40;
  const positions = new Float32Array(count * 3);
  const angles = new Float32Array(count);
  const radii = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (i % 3) * 0.21;
    const r = 0.22 + (i % 5) * 0.055;
    const z = -0.35 - (i / count) * 1.15;
    angles[i] = a;
    radii[i] = r;
    speeds[i] = 0.85 + (i % 4) * 0.28;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = Math.sin(a) * r;
    positions[i * 3 + 2] = z;
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  geo.setAttribute('position', posAttr);

  const mat = new THREE.PointsMaterial({
    map: tex,
    color: 0xfef9c3,
    size: 0.048,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = 60;
  points.frustumCulled = false;
  group.add(points);

  let spinPhase = 0;

  return {
    group,
    update: (dt: number, pulse: number, direction: number, teleBlend: number) => {
      const strength = pulse * teleBlend;
      if (strength <= 0.01) {
        group.visible = false;
        mat.opacity = 0;
        return;
      }
      group.visible = true;
      mat.opacity = Math.min(0.85, strength * 0.9);
      mat.size = 0.038 + strength * 0.026;

      spinPhase += dt * (direction >= 0 ? 1.1 : -1.1) * (0.6 + strength * 1.4);
      const travel = dt * (direction >= 0 ? 1.85 : -1.85) * (0.5 + strength * 1.6);

      for (let i = 0; i < count; i++) {
        let z = positions[i * 3 + 2] + travel * speeds[i];
        if (z > -0.32) z = -1.5;
        if (z < -1.5) z = -0.32;

        // Subtle radial expansion near the camera lens for authentic warp parallax
        const depthT = (z + 1.5) / 1.18; // 0 far -> 1 near eye
        const r = radii[i] * (0.72 + depthT * 0.58);
        const a = angles[i] + spinPhase * 0.45;
        positions[i * 3] = Math.cos(a) * r;
        positions[i * 3 + 1] = Math.sin(a) * r;
        positions[i * 3 + 2] = z;
      }
      posAttr.needsUpdate = true;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export interface LittlePrinceDialoguePair {
  prince: string;
  rose: string;
}

export const LITTLE_PRINCE_DIALOGUES: LittlePrinceDialoguePair[] = [
  {
    prince: 'Olha a aurora boreal dançando no céu do globo! Parece um véu de esmeralda e violeta.',
    rose: 'Um espetáculo admirável... embora nenhuma aurora boreal tenha o meu rubor!',
  },
  {
    prince: 'Quando a aurora boreal acende sobre os pinheiros, até as renas param para sonhar.',
    rose: 'Elas com certeza pensam que a aurora boreal copiou as cores do meu amanhecer!',
  },
  {
    prince: 'Será que a aurora boreal nasce quando alguém faz um pedido sincero de Natal?',
    rose: 'Ou quando eu brilho um pouquinho mais forte sob minha redoma de cristal!',
  },
  {
    prince: 'Veja como o céu reflete a aurora boreal até na cúpula de vidro do globo!',
    rose: 'Parece magia de Natal pintando o vidro... dá até vontade de aplaudir!',
  },
  {
    prince: 'Olha lá embaixo, Rosa! Um globo de neve inteiro aceso com renas e duendes!',
    rose: 'Bonito, sim... mas nenhuma daquelas luzinhas tem o charme dos meus quatro espinhos!',
  },
  {
    prince: 'Tem alguém lá na vila nos espiando pela luneta bem agora!',
    rose: 'Então ajeite esse cachecol dourado! Uma rosa única precisa estar impecável.',
  },
  {
    prince: 'Já varri nossos três vulcões hoje e arranquei todos os brotos de baobá.',
    rose: 'Muito bem! Agora confere minha redoma de vidro... o vento espacial está gelado!',
  },
  {
    prince: 'Foi o tempo que dediquei a você que tornou você tão importante no universo.',
    rose: 'Que frase linda, principezinho... mas não esquece da minha água fresca, viu?',
  },
  {
    prince: 'No Natal, cada estrela no céu parece um guizo dourado rindo baixinho.',
    rose: 'E o meu perfume chega até a vila e vence os biscoitos de gengibre!',
  },
  {
    prince: 'O essencial é invisível aos olhos... mas o coração sente daqui de cima.',
    rose: 'Feliz Natal, viajante da luneta! Cuide com carinho do seu pequeno mundo.',
  },
  {
    prince: 'Em um planeta tão miúdo, basta puxar a cadeira para ver o pôr do sol!',
    rose: 'E as minhas pétalas ficam ainda mais aveludadas na luz dourada do entardecer.',
  },
  {
    prince: 'Desenhei um carneirinho na caixa... mas prometo que ele veio de focinheira!',
    rose: 'Acho bom mesmo! Minhas pétalas são raras demais para virar lanche de carneiro!',
  },
  {
    prince: 'A raposa me segredou que a gente só conhece de verdade aquilo que cativa.',
    rose: 'E você me cativou, príncipe... por isso sou única entre milhões de flores.',
  },
  {
    prince: 'Se alguém ama uma flor única entre as estrelas, isso basta para ser feliz.',
    rose: 'Viu só? Eu dizia que valia a pena regar minhas raízes toda manhã!',
  },
  {
    prince: 'As estrelas se acendem lá em cima para que cada um encontre a sua um dia.',
    rose: 'A minha estrela mora bem ao seu lado... mesmo quando você reclama do frio!',
  },
  {
    prince: 'Os adultos vivem contando números... e lá embaixo todos só querem brincar na neve!',
    rose: 'Deveriam guardar as calculadoras e aprender a sentir o perfume de uma flor.',
  },
  {
    prince: 'Veja os duendes rindo perto da fogueira e dos coelhos! Parecem tão leves.',
    rose: 'Uma fogueirinha cósmica cairia bem... meus espinhos estão quase tiritando!',
  },
  {
    prince: 'Nunca se deve dar ouvidos às queixas das flores... basta admirá-las.',
    rose: 'Queixas?! Eu apenas cobro a atenção devida à flor mais nobre da galáxia!',
  },
  {
    prince: 'Mesmo que eu visite mil planetas, meu coração sempre volta para você.',
    rose: 'Eu sei, meu pequeno príncipe... agora me cubra com a redoma com cuidado.',
  },
  {
    prince: 'Ouço o sino da roleta natalina ecoando no espaço... é noite de Natal!',
    rose: 'Que o sino traga paz à vila inteira. E feliz Natal para você também!',
  },
  {
    prince: 'Viu a coruja branca voando de telhado em telhado lá dentro do globo?',
    rose: 'Vi sim! Ela tem quase tanta elegância quanto eu... quase!',
  },
  {
    prince: 'As renas puxam o ar gelado com o nariz vermelho brilhando na nevasca!',
    rose: 'Se o vento delas bater aqui em cima, trate de colocar meu biombo na hora!',
  },
  {
    prince: 'Aquele globo de cristal guarda uma vila inteira dentro de uma bolha de luz.',
    rose: 'Pois a minha redoma também guarda um universo inteiro... a mim mesma!',
  },
  {
    prince: 'Às vezes sinto saudade da raposa dourada e dos trigais que balançam ao vento.',
    rose: 'O trigo tem a cor dos seus cabelos... mas sou eu quem perfuma as suas noites.',
  },
  {
    prince: 'Conheci um astrônomo que só anotava estrelas grandes e esquecia as pequenas.',
    rose: 'Que tolice! As coisas mais preciosas cabem na palma da mão.',
  },
  {
    prince: 'Olha o farol da montanha girando na neve para guiar quem está longe de casa.',
    rose: 'É bonito ver alguém acender luzes para que ninguém se perca no escuro.',
  },
  {
    prince: 'Meus dois vulcões ativos até esquentam os pés da nossa pequena planície!',
    rose: 'Ótimo para esquentar meu chá imaginário e afastar a geada das minhas folhas.',
  },
  {
    prince: 'Não tenha medo dos tigres, Rosa! Não existem tigres neste asteroide.',
    rose: 'Não temo tigre algum! Tenho quatro espinhos afiados para me defender.',
  },
  {
    prince: 'Mas você morre de medo de correntes de ar... vou fechar bem a redoma.',
    rose: 'Medo, não! Uma flor de alta estirpe apenas exige cuidados refinados.',
  },
  {
    prince: 'Um rei me ofereceu um planeta inteiro, mas não havia flores nem canções lá.',
    rose: 'Fez muito bem em recusar! De que vale um trono sem ninguém para cativar?',
  },
  {
    prince: 'O acendedor de lampiões trabalhava sem descanso para iluminar a noite alheia.',
    rose: 'Entre tantos adultos apressados, esse ao menos cuidava de algo belo.',
  },
  {
    prince: 'O que deixa o deserto tão bonito é saber que ele esconde um poço em algum lugar.',
    rose: 'E o que deixa o céu infinito mais doce é a minha companhia ao seu lado.',
  },
  {
    prince: 'Todas as estrelas lá fora parecem quinhentos milhões de guizos cantando.',
    rose: 'E a sua risada, principezinho, é a música mais bonita deste Natal.',
  },
  {
    prince: 'Olha os coelhinhos na neve! Aposto que adorariam cenouras docinhas hoje.',
    rose: 'Contanto que fiquem bem longe do meu jardim de musgo, podem pular à vontade!',
  },
  {
    prince: 'A roda da roleta gira cheia de presentes brilhando no centro da praça.',
    rose: 'O melhor presente de todo o cosmos já está aqui bem na sua frente, bobinho!',
  },
  {
    prince: 'Cada floco de neve parece uma estrela que decidiu visitar a vila na terra.',
    rose: 'Pois avise esses flocos para não esfriarem demais o nosso observador da luneta!',
  },
  {
    prince: 'Você acha que lá na vila eles também olham para as estrelas fazendo desejos?',
    rose: 'Com certeza! E talvez o desejo de alguém fosse justamente nos encontrar hoje.',
  },
  {
    prince: 'Prometo nunca deixar você sozinha no silêncio frio do espaço, minha Rosa.',
    rose: 'E eu prometo desabrochar a cada manhã só para ver seu sorriso.',
  },
];

export interface ObservatoryTelescopeRig {
  group: THREE.Group;
  pickTargets: THREE.Object3D[];
  opticalTubeGroup: THREE.Group;
  eyepieceAnchor: THREE.Object3D;
  yawPivot: THREE.Group;
  altitudePivot: THREE.Group;
  setAimAngles: (worldYaw: number, worldPitch: number) => void;
  setHighlight: (highlighted: boolean, elapsed: number) => void;
  dispose: () => void;
}

export interface LittlePrincePlanetRig {
  group: THREE.Group;
  resetDialogue: () => void;
  setSimplifiedMode: (simplified: boolean) => void;
  update: (dt: number, elapsed: number, telescopeActive: boolean) => void;
  dispose: () => void;
}

export function createObservatoryTelescope(
  sharedMats: SharedSceneMaterials,
  isLow = false
): ObservatoryTelescopeRig {
  const group = new THREE.Group();
  group.name = 'Telescopio_Observatorio';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Dedicated rich observatory materials
  const navyEnamelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f2744,
      roughness: 0.28,
      metalness: 0.45,
    })
  );
  const lensGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.48,
      roughness: 0.08,
      metalness: 0.85,
    })
  );
  const rubberCupMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.86,
      metalness: 0.05,
    })
  );
  const highlightBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9a83e,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.14,
      roughness: 0.22,
      metalness: 0.94,
    })
  );
  const stonePlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.86,
      metalness: 0.08,
    })
  );

  // 1. Stone & Walnut Observation Plinth (grounded flush at y = 0)
  const plinthStoneGeo = trackGeo(new THREE.CylinderGeometry(0.95, 1.06, 0.16, 16));
  const plinthStone = new THREE.Mesh(plinthStoneGeo, stonePlinthMat);
  plinthStone.position.y = 0.08;
  plinthStone.receiveShadow = true;
  if (!isLow) plinthStone.castShadow = true;
  group.add(plinthStone);

  const plinthWoodGeo = trackGeo(new THREE.CylinderGeometry(0.84, 0.88, 0.07, 16));
  const plinthWood = new THREE.Mesh(plinthWoodGeo, sharedMats.walnut);
  plinthWood.position.y = 0.19;
  plinthWood.receiveShadow = true;
  group.add(plinthWood);

  // Subtle snow rim dusting around plinth base
  const snowRimGeo = trackGeo(new THREE.TorusGeometry(0.98, 0.085, 8, 20));
  snowRimGeo.rotateX(Math.PI / 2);
  const snowRim = new THREE.Mesh(snowRimGeo, sharedMats.snow);
  snowRim.position.y = 0.045;
  snowRim.scale.set(1, 0.55, 1);
  group.add(snowRim);

  // 2. Mahogany Tripod Legs & Brass Ferrules
  const tripodTopY = 1.24;
  const legSpreadR = 0.58;
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.022, 1.18, 10));
  const ferruleGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.02, 0.11, 10));
  const footGeo = trackGeo(new THREE.SphereGeometry(0.03, 8, 8));

  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + 0.35;
    const footX = Math.cos(angle) * legSpreadR;
    const footZ = Math.sin(angle) * legSpreadR;
    const footY = 0.22;

    const dx = -footX * 0.84;
    const dy = tripodTopY - footY;
    const dz = -footZ * 0.84;
    const legMid = new THREE.Vector3(
      footX + dx * 0.5,
      footY + dy * 0.5,
      footZ + dz * 0.5
    );

    const legPivot = new THREE.Group();
    legPivot.position.copy(legMid);
    legPivot.lookAt(footX * 0.16, tripodTopY, footZ * 0.16);
    legPivot.rotateX(Math.PI / 2);

    const legMesh = new THREE.Mesh(legGeo, sharedMats.walnut);
    if (!isLow) legMesh.castShadow = true;
    legPivot.add(legMesh);

    const ferrule = new THREE.Mesh(ferruleGeo, highlightBrassMat);
    ferrule.position.y = -0.52;
    legPivot.add(ferrule);

    group.add(legPivot);

    const footMesh = new THREE.Mesh(footGeo, highlightBrassMat);
    footMesh.position.set(footX, footY, footZ);
    group.add(footMesh);
  }

  // Central spreader ring & brass tripod hub
  const spreaderGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.016, 8, 16));
  spreaderGeo.rotateX(Math.PI / 2);
  const spreader = new THREE.Mesh(spreaderGeo, highlightBrassMat);
  spreader.position.y = 0.72;
  group.add(spreader);

  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 14));
  const hubMesh = new THREE.Mesh(hubGeo, highlightBrassMat);
  hubMesh.position.y = tripodTopY;
  group.add(hubMesh);

  // 3. Rotating Azimuth Fork Mount & Altitude Pivot
  const yawPivot = new THREE.Group();
  yawPivot.position.set(0, tripodTopY + 0.06, 0);
  group.add(yawPivot);

  const yokeBaseGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.095, 0.08, 14));
  const yokeBase = new THREE.Mesh(yokeBaseGeo, highlightBrassMat);
  yokeBase.position.y = 0.04;
  yawPivot.add(yokeBase);

  const yokeArmGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.22, 0.068));
  const leftArm = new THREE.Mesh(yokeArmGeo, highlightBrassMat);
  leftArm.position.set(-0.105, 0.16, 0);
  yawPivot.add(leftArm);

  const rightArm = new THREE.Mesh(yokeArmGeo, highlightBrassMat);
  rightArm.position.set(0.105, 0.16, 0);
  yawPivot.add(rightArm);

  // Altitude trunnion pivot (optical axis aims down -Z!)
  const altitudePivot = new THREE.Group();
  altitudePivot.position.set(0, 0.25, 0);
  yawPivot.add(altitudePivot);

  // Brass cradle trunnion axle
  const axleGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.26, 12));
  axleGeo.rotateZ(Math.PI / 2);
  const axle = new THREE.Mesh(axleGeo, highlightBrassMat);
  altitudePivot.add(axle);

  // 4. Composite Optical Tube Group (aimed along -Z, eyepiece at +Z)
  const opticalTubeGroup = new THREE.Group();
  altitudePivot.add(opticalTubeGroup);

  // Brass cradle ring around barrel center
  const cradleRingGeo = trackGeo(new THREE.CylinderGeometry(0.092, 0.092, 0.14, 18));
  cradleRingGeo.rotateX(Math.PI / 2);
  const cradleRing = new THREE.Mesh(cradleRingGeo, highlightBrassMat);
  opticalTubeGroup.add(cradleRing);

  // Deep midnight-blue enameled main tube
  const mainTubeGeo = trackGeo(new THREE.CylinderGeometry(0.078, 0.072, 0.88, 18));
  mainTubeGeo.rotateX(Math.PI / 2);
  const mainTube = new THREE.Mesh(mainTubeGeo, navyEnamelMat);
  mainTube.position.z = -0.14;
  if (!isLow) mainTube.castShadow = true;
  opticalTubeGroup.add(mainTube);

  // Front brass dew shield & objective lens
  const dewShieldGeo = trackGeo(new THREE.CylinderGeometry(0.092, 0.082, 0.24, 18));
  dewShieldGeo.rotateX(Math.PI / 2);
  const dewShield = new THREE.Mesh(dewShieldGeo, highlightBrassMat);
  dewShield.position.z = -0.66;
  opticalTubeGroup.add(dewShield);

  const objLensGeo = trackGeo(new THREE.SphereGeometry(0.076, 16, 12));
  const objLens = new THREE.Mesh(objLensGeo, lensGlassMat);
  objLens.scale.set(1, 1, 0.28);
  objLens.position.z = -0.74;
  opticalTubeGroup.add(objLens);

  // Decorative brass trim collars
  const trimGeo = trackGeo(new THREE.TorusGeometry(0.08, 0.011, 8, 18));
  const trimFront = new THREE.Mesh(trimGeo, highlightBrassMat);
  trimFront.position.z = -0.54;
  opticalTubeGroup.add(trimFront);

  const trimRear = new THREE.Mesh(trimGeo, highlightBrassMat);
  trimRear.position.z = 0.28;
  opticalTubeGroup.add(trimRear);

  // Rear focuser drawtube, knurled focus wheels & rubber eyepiece cup
  const focuserGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.056, 0.22, 14));
  focuserGeo.rotateX(Math.PI / 2);
  const focuser = new THREE.Mesh(focuserGeo, highlightBrassMat);
  focuser.position.z = 0.39;
  opticalTubeGroup.add(focuser);

  const eyeCupGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.028, 0.065, 14));
  eyeCupGeo.rotateX(Math.PI / 2);
  const eyeCup = new THREE.Mesh(eyeCupGeo, rubberCupMat);
  eyeCup.position.z = 0.52;
  opticalTubeGroup.add(eyeCup);

  const eyeLensGeo = trackGeo(new THREE.CircleGeometry(0.022, 14));
  const eyeLens = new THREE.Mesh(eyeLensGeo, lensGlassMat);
  eyeLens.position.z = 0.554;
  opticalTubeGroup.add(eyeLens);

  // Twin focus knobs
  const focusShaftGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8));
  focusShaftGeo.rotateZ(Math.PI / 2);
  const focusShaft = new THREE.Mesh(focusShaftGeo, highlightBrassMat);
  focusShaft.position.set(0, -0.02, 0.37);
  opticalTubeGroup.add(focusShaft);

  const focusKnobGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 12));
  focusKnobGeo.rotateZ(Math.PI / 2);
  const knobL = new THREE.Mesh(focusKnobGeo, highlightBrassMat);
  knobL.position.set(-0.088, -0.02, 0.37);
  opticalTubeGroup.add(knobL);
  const knobR = new THREE.Mesh(focusKnobGeo, highlightBrassMat);
  knobR.position.set(0.088, -0.02, 0.37);
  opticalTubeGroup.add(knobR);

  // Miniature brass finderscope on top of the main barrel
  const finderBracketGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.065, 0.022));
  const brF = new THREE.Mesh(finderBracketGeo, highlightBrassMat);
  brF.position.set(0.03, 0.105, -0.26);
  opticalTubeGroup.add(brF);
  const brR = new THREE.Mesh(finderBracketGeo, highlightBrassMat);
  brR.position.set(0.03, 0.105, -0.04);
  opticalTubeGroup.add(brR);

  const finderTubeGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.018, 0.36, 12));
  finderTubeGeo.rotateX(Math.PI / 2);
  const finderTube = new THREE.Mesh(finderTubeGeo, highlightBrassMat);
  finderTube.position.set(0.03, 0.14, -0.15);
  opticalTubeGroup.add(finderTube);

  // Camera eye anchor slightly ahead of the pivot along optical -Z
  const eyepieceAnchor = new THREE.Object3D();
  eyepieceAnchor.position.set(0, 0, -0.45);
  altitudePivot.add(eyepieceAnchor);

  // 5. Cozy Brass Guide Lantern on Plinth Corner so the telescope gleams warmly at night
  const lanPostGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.92, 10));
  const lanPost = new THREE.Mesh(lanPostGeo, sharedMats.castIron);
  lanPost.position.set(-0.62, 0.65, -0.48);
  group.add(lanPost);

  const lanArmGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.025, 0.025));
  const lanArm = new THREE.Mesh(lanArmGeo, sharedMats.castIron);
  lanArm.position.set(-0.54, 1.1, -0.48);
  group.add(lanArm);

  const lanCapGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.06, 8));
  const lanCap = new THREE.Mesh(lanCapGeo, highlightBrassMat);
  lanCap.position.set(-0.46, 1.07, -0.48);
  group.add(lanCap);

  const lanGlobeGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.038, 0.11, 8));
  const lanGlobe = new THREE.Mesh(lanGlobeGeo, sharedMats.lampGlass);
  lanGlobe.position.set(-0.46, 0.99, -0.48);
  group.add(lanGlobe);

  // 6. Generous invisible raycast collider covering tripod & optical tube for effortless aiming
  const hitProxyGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.62, 1.72, 10));
  const hitProxyMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const hitProxy = new THREE.Mesh(hitProxyGeo, hitProxyMat);
  hitProxy.position.y = 0.92;
  group.add(hitProxy);

  const pickTargets: THREE.Object3D[] = [hitProxy, mainTube, dewShield, focuser];

  return {
    group,
    pickTargets,
    opticalTubeGroup,
    eyepieceAnchor,
    yawPivot,
    altitudePivot,
    setAimAngles: (worldYaw: number, worldPitch: number) => {
      yawPivot.rotation.y = worldYaw;
      altitudePivot.rotation.x = worldPitch;
    },
    setHighlight: (highlighted: boolean, elapsed: number) => {
      const targetIntensity = highlighted ? 0.34 + 0.16 * Math.sin(elapsed * 6.0) : 0.12;
      highlightBrassMat.emissiveIntensity = THREE.MathUtils.lerp(
        highlightBrassMat.emissiveIntensity,
        targetIntensity,
        0.22
      );
      lensGlassMat.emissiveIntensity = highlighted ? 0.85 : 0.45;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.22, cy - r * 0.22, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.22, cy + r * 0.22, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.22, cy + r * 0.22, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.22, cy - r * 0.22, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCosmicSpeechBubble(
  canvas: HTMLCanvasElement,
  text: string,
  accentHex: string,
  topHex: string,
  bottomHex: string,
  tailAlign: 'left' | 'right'
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const bx = 34;
  const by = 24;
  const bw = W - 68;
  const bh = H - 134;
  const br = 54;
  const tailBaseX = tailAlign === 'left' ? bx + bw * 0.30 : bx + bw * 0.70;
  const tailTipX = tailAlign === 'left' ? tailBaseX - 30 : tailBaseX + 30;
  const tailTipY = by + bh + 72;

  const traceBubblePath = () => {
    ctx.beginPath();
    ctx.moveTo(bx + br, by);
    ctx.lineTo(bx + bw - br, by);
    ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + br);
    ctx.lineTo(bx + bw, by + bh - br);
    ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - br, by + bh);
    if (tailAlign === 'right') {
      ctx.lineTo(tailBaseX + 34, by + bh);
      ctx.quadraticCurveTo(tailBaseX + 26, by + bh + 40, tailTipX, tailTipY);
      ctx.quadraticCurveTo(tailBaseX - 4, by + bh + 34, tailBaseX - 24, by + bh);
    } else {
      ctx.lineTo(tailBaseX + 24, by + bh);
      ctx.quadraticCurveTo(tailBaseX + 4, by + bh + 34, tailTipX, tailTipY);
      ctx.quadraticCurveTo(tailBaseX - 26, by + bh + 40, tailBaseX - 34, by + bh);
    }
    ctx.lineTo(bx + br, by + bh);
    ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - br);
    ctx.lineTo(bx, by + br);
    ctx.quadraticCurveTo(bx, by, bx + br, by);
    ctx.closePath();
  };

  // Soft outer shadow + warm storybook gradient card fill
  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.62)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  traceBubblePath();
  const grad = ctx.createLinearGradient(0, by, 0, by + bh);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.62, topHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Crisp outer obsidian contour + rich accent filigree border
  ctx.save();
  traceBubblePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 13;
  ctx.strokeStyle = '#020617';
  ctx.stroke();

  ctx.lineWidth = 7;
  ctx.strokeStyle = accentHex;
  ctx.stroke();
  ctx.restore();

  // Delicate inner satin highlight frame + top gloss arc
  const inPad = 14;
  const ibx = bx + inPad;
  const iby = by + inPad;
  const ibw = bw - inPad * 2;
  const ibh = bh - inPad * 2;
  const ibr = br - 12;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ibx + ibr, iby);
  ctx.lineTo(ibx + ibw - ibr, iby);
  ctx.quadraticCurveTo(ibx + ibw, iby, ibx + ibw, iby + ibr);
  ctx.lineTo(ibx + ibw, iby + ibh - ibr);
  ctx.quadraticCurveTo(ibx + ibw, iby + ibh, ibx + ibw - ibr, iby + ibh);
  ctx.lineTo(ibx + ibr, iby + ibh);
  ctx.quadraticCurveTo(ibx, iby + ibh, ibx, iby + ibh - ibr);
  ctx.lineTo(ibx, iby + ibr);
  ctx.quadraticCurveTo(ibx, iby, ibx + ibr, iby);
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.stroke();

  // Soft top highlight sheen
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, iby, 0, iby + 72);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(ibx, iby, ibw, 72);
  ctx.restore();

  // Subtle corner starlight flourishes
  drawFourPointSparkle(ctx, bx + 44, by + 40, 12, accentHex);
  drawFourPointSparkle(ctx, bx + bw - 44, by + bh - 40, 12, accentHex);
  drawFourPointSparkle(ctx, bx + bw - 68, by + 34, 7, accentHex);

  // Word-wrapped dialogue text: darker (#020617), larger, thicker (800 weight + ink stroke)
  const wrapText = (fontPx: number) => {
    ctx.font = `800 ${fontPx}px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif`;
    const words = text.split(' ');
    const lines: string[] = [];
    let cur = '';
    const maxW = bw - 112;
    for (let i = 0; i < words.length; i++) {
      const test = cur + words[i] + ' ';
      if (ctx.measureText(test).width > maxW && cur.length > 0) {
        lines.push(cur.trimEnd());
        cur = words[i] + ' ';
      } else {
        cur = test;
      }
    }
    if (cur.trim().length > 0) lines.push(cur.trimEnd());
    return lines;
  };

  let fontPx = 56;
  let lines = wrapText(fontPx);
  let lineH = 72;
  if (lines.length > 3) {
    fontPx = 47;
    lines = wrapText(fontPx);
    lineH = 60;
  }
  if (lines.length > 4) {
    fontPx = 40;
    lines = wrapText(fontPx);
    lineH = 52;
  }

  const visibleLines = Math.min(4, lines.length);
  const blockH = visibleLines * lineH;
  const startY = by + Math.max(26, (bh - blockH) * 0.5);

  ctx.font = `800 ${fontPx}px "Outfit", "Plus Jakarta Sans", "Arial", sans-serif`;
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 2.0;
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const centerX = bx + bw * 0.5;
  for (let i = 0; i < visibleLines; i++) {
    ctx.strokeText(lines[i], centerX, startY + i * lineH);
    ctx.fillText(lines[i], centerX, startY + i * lineH);
  }
}

function createCurvedRosePetalGeo(
  width: number,
  height: number,
  cupDepth: number,
  curlTip: number,
  segU = 12,
  segV = 12,
  innerHex = 0x881337,
  edgeHex = 0xfb7185,
  ruffleAmp = 0.012,
  rufflePhase = 0
): THREE.BufferGeometry {
  const cols = segU + 1;
  const rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  const cInner = new THREE.Color(innerHex);
  const cMid = cInner.clone().lerp(new THREE.Color(edgeHex), 0.56);
  const cEdge = new THREE.Color(edgeHex);
  const tmpC = new THREE.Color();

  for (let iv = 0; iv < rows; iv++) {
    const v = iv / segV;
    // Narrow attachment claw swelling into broad rounded heart-petal
    const widthProfile =
      0.14 +
      0.86 * Math.sin(Math.pow(v, 0.7) * Math.PI * 0.89) +
      0.11 * Math.sin(v * Math.PI);
    const halfW = width * 0.5 * widthProfile;
    const cupFactor = Math.sin(v * Math.PI * 0.88);
    const curlT = v > 0.52 ? Math.pow((v - 0.52) / 0.48, 1.72) : 0;

    for (let iu = 0; iu < cols; iu++) {
      const u = (iu / segU) * 2 - 1; // -1..1
      const idx = iv * cols + iu;

      // Subtle central heart cleft + delicate organic margin ruffle near petal rim
      const rimNotch =
        v > 0.74 ? ((v - 0.74) / 0.26) * 0.068 * height * Math.exp(-u * u * 11) : 0;
      const edgeMask = Math.pow(v, 1.6) * (0.45 + 0.55 * Math.abs(u));
      const ruffle =
        ruffleAmp *
        edgeMask *
        Math.sin(u * Math.PI * 2.4 + rufflePhase + v * 1.3);
      // Subtle radial petal veins along the inner bowl
      const veinRelief =
        0.0032 * Math.sin(u * Math.PI * 5.0) * Math.sin(v * Math.PI) * (1 - Math.abs(u) * 0.4);

      const x = u * halfW;
      const y = v * height - rimNotch + ruffle * 0.35;
      const cupZ = cupDepth * (1 - u * u * 0.94) * cupFactor;
      const curlZ = curlTip * curlT * (0.55 + 0.45 * Math.cos(u * Math.PI * 0.48));
      const z = cupZ - curlZ + ruffle + veinRelief;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      // Rich botanical color gradient: deep velvety heart -> vivid mid -> sunlit rim
      const edgeFactor = THREE.MathUtils.clamp(v * 0.78 + Math.abs(u) * 0.28, 0, 1);
      if (edgeFactor < 0.5) {
        tmpC.copy(cInner).lerp(cMid, edgeFactor * 2);
      } else {
        tmpC.copy(cMid).lerp(cEdge, (edgeFactor - 0.5) * 2);
      }
      colors[idx * 3] = tmpC.r;
      colors[idx * 3 + 1] = tmpC.g;
      colors[idx * 3 + 2] = tmpC.b;

      uvs[idx * 2] = iu / segU;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBotanicalRoseLeafGeo(
  length: number,
  width: number,
  segU = 8,
  segV = 12,
  baseHex = 0x166534,
  tipHex = 0x4ade80
): THREE.BufferGeometry {
  const cols = segU + 1;
  const rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const indices: number[] = [];

  const cBase = new THREE.Color(baseHex);
  const cTip = new THREE.Color(tipHex);
  const cVein = new THREE.Color(0x86efac);
  const tmpC = new THREE.Color();

  for (let iv = 0; iv < rows; iv++) {
    const v = iv / segV; // 0 = petiole base, 1 = pointed apex
    const baseEnvelope = Math.sin(Math.pow(v, 0.66) * Math.PI);
    const toothRipple = 1 + 0.095 * Math.sin(v * Math.PI * 11) * Math.sin(v * Math.PI);
    const halfW = width * 0.5 * baseEnvelope * toothRipple;
    const archY = -Math.pow(v, 1.85) * length * 0.24 + Math.sin(v * Math.PI) * length * 0.045;

    for (let iu = 0; iu < cols; iu++) {
      const u = (iu / segU) * 2 - 1;
      const idx = iv * cols + iu;

      const z = u * halfW;
      const x = v * length;
      const vFold = Math.abs(u) * width * 0.16 * Math.sin(v * Math.PI);
      const lateralVein = 0.0022 * Math.sin((v * 5.5 - Math.abs(u) * 2.2) * Math.PI) * Math.sin(v * Math.PI);
      const y = archY + vFold + lateralVein;

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      tmpC.copy(cBase).lerp(cTip, Math.pow(v, 0.85) * 0.72 + Math.abs(u) * 0.22);
      if (Math.abs(u) < 0.14) {
        tmpC.lerp(cVein, (1 - Math.abs(u) / 0.14) * 0.35);
      }
      colors[idx * 3] = tmpC.r;
      colors[idx * 3 + 1] = tmpC.g;
      colors[idx * 3 + 2] = tmpC.b;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createCalyxSepalGeo(length: number, width: number, segU = 6, segV = 10): THREE.BufferGeometry {
  const cols = segU + 1;
  const rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const indices: number[] = [];

  const cBase = new THREE.Color(0x15803d);
  const cTip = new THREE.Color(0x84cc16);
  const tmpC = new THREE.Color();

  for (let iv = 0; iv < rows; iv++) {
    const v = iv / segV;
    // Broad base cupping the receptacle, tapering cleanly into a recurved acuminate tip
    const halfW = width * 0.5 * (1 - Math.pow(v, 1.15)) * (0.85 + 0.35 * Math.sin(v * Math.PI));
    const archY = Math.sin(v * Math.PI * 0.78) * length * 0.18 - Math.pow(v, 2.2) * length * 0.42;

    for (let iu = 0; iu < cols; iu++) {
      const u = (iu / segU) * 2 - 1;
      const idx = iv * cols + iu;
      const cup = (1 - u * u) * width * 0.14 * (1 - v);
      positions[idx * 3] = v * length;
      positions[idx * 3 + 1] = archY - cup;
      positions[idx * 3 + 2] = u * halfW;

      tmpC.copy(cBase).lerp(cTip, Math.pow(v, 1.1) * 0.85);
      colors[idx * 3] = tmpC.r;
      colors[idx * 3 + 1] = tmpC.g;
      colors[idx * 3 + 2] = tmpC.b;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createHookedThornGeo(): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(0.017, 0.068, 8, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp((y + 0.034) / 0.068, 0, 1);
    // Broad compressed base tapering into a sharp recurved rose prickle
    pos.setX(i, pos.getX(i) * (0.72 + 0.38 * (1 - t)));
    pos.setZ(i, pos.getZ(i) * (1.28 - 0.55 * t) - Math.pow(t, 1.85) * 0.028);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createTaperedTubeGeo(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegs = 20,
  radialSegs = 8
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, baseRadius, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringStride = radialSegs + 1;
  const tmpCenter = new THREE.Vector3();
  const tmpVert = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, tmpCenter);
    const scale = THREE.MathUtils.lerp(1.0, tipRadius / Math.max(0.001, baseRadius), t);
    for (let r = 0; r < ringStride; r++) {
      const idx = i * ringStride + r;
      if (idx >= pos.count) continue;
      tmpVert.fromBufferAttribute(pos, idx);
      tmpVert.sub(tmpCenter).multiplyScalar(scale).add(tmpCenter);
      pos.setXYZ(idx, tmpVert.x, tmpVert.y, tmpVert.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSculptedPrinceHeadGeo(radius = 0.205): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 28, 22);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / radius;
    const ny = v.y / radius;
    const nz = v.z / radius;

    // Gentle elongated portrait proportion (slightly taller cranium, softer jaw taper)
    let x = v.x * 0.96;
    let y = v.y * 1.05;
    let z = v.z * 0.96;

    // Taper lower jaw & project soft rounded chin forward without separate-sphere seams
    if (ny < 0.05) {
      const jawT = THREE.MathUtils.clamp((0.05 - ny) / 1.05, 0, 1);
      x *= 1 - jawT * 0.22;
      if (nz > -0.1) {
        z += Math.sin(jawT * Math.PI) * 0.022 * Math.max(0, nz + 0.15);
      }
    }

    // Full gentle storybook cheeks around mid-face
    if (nz > 0.15) {
      const cheekL = Math.exp(-Math.pow((nx + 0.44) / 0.28, 2) - Math.pow((ny + 0.24) / 0.28, 2));
      const cheekR = Math.exp(-Math.pow((nx - 0.44) / 0.28, 2) - Math.pow((ny + 0.24) / 0.28, 2));
      const cheekBoost = (cheekL + cheekR) * 0.015;
      z += cheekBoost;
      x += Math.sign(nx) * cheekBoost * 0.4;

      // Soft brow arch & subtle eye-socket recess so eyes nest naturally beneath brow
      const eyeL = Math.exp(-Math.pow((nx + 0.34) / 0.19, 2) - Math.pow((ny - 0.08) / 0.18, 2));
      const eyeR = Math.exp(-Math.pow((nx - 0.34) / 0.19, 2) - Math.pow((ny - 0.08) / 0.18, 2));
      z -= (eyeL + eyeR) * 0.014;

      const browArch = Math.exp(-Math.pow((ny - 0.28) / 0.15, 2)) * (1 - Math.min(1, Math.abs(nx) * 1.15));
      z += browArch * 0.011;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createSweptHairLockGeo(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegs = 12,
  radialSegs = 8,
  ribbonFlatten = 0.62
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, baseRadius, radialSegs, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const ringStride = radialSegs + 1;
  const tmpCenter = new THREE.Vector3();
  const tmpVert = new THREE.Vector3();
  const tmpRadialOut = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, tmpCenter);
    tmpRadialOut.copy(tmpCenter).normalize();
    // Swell organically in mid-lock then taper cleanly to a painted-curl point
    const scale =
      THREE.MathUtils.lerp(1.0, tipRadius / Math.max(0.001, baseRadius), Math.pow(t, 1.18)) *
      (0.86 + 0.28 * Math.sin(t * Math.PI));
    for (let r = 0; r < ringStride; r++) {
      const idx = i * ringStride + r;
      if (idx >= pos.count) continue;
      tmpVert.fromBufferAttribute(pos, idx);
      tmpVert.sub(tmpCenter).multiplyScalar(scale);
      // Slightly flatten along radial head normal so curls read like broad sculpted hair ribbons
      const radialProj = tmpVert.dot(tmpRadialOut);
      tmpVert.addScaledVector(tmpRadialOut, -radialProj * (1 - ribbonFlatten));
      tmpVert.add(tmpCenter);
      pos.setXYZ(idx, tmpVert.x, tmpVert.y, tmpVert.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function createLittlePrincePlanet(isLow = false): LittlePrincePlanetRig {
  const group = new THREE.Group();
  group.name = 'Asteroide_B612_Pequeno_Principe';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const planetFloatGroup = new THREE.Group();
  group.add(planetFloatGroup);

  // Group containing all close-up details (high-poly figures, close-up props, point lights, bubbles)
  // When viewed from afar in the sky, this group is hidden for 60fps mobile performance.
  const closeUpDetailGroup = new THREE.Group();
  planetFloatGroup.add(closeUpDetailGroup);

  // 3-Point Storybook Cosmic Lighting: warm golden sunset key + cool indigo-violet space rim
  const planetSun = new THREE.PointLight(0xffe9b5, 44, 26, 1.35);
  planetSun.position.set(-4.8, 5.5, 6.2);
  closeUpDetailGroup.add(planetSun);

  const planetRimLight = new THREE.PointLight(0x93c5fd, 22, 24, 1.35);
  planetRimLight.position.set(5.4, -3.2, -4.8);
  closeUpDetailGroup.add(planetRimLight);

  // 1. Asteroid B-612 Body (high-detail cratered planetoid, moss meadow crest, stratified sandstone & shader micro-relief)
  const planetRadius = 2.38;
  const planetGeo = trackGeo(new THREE.IcosahedronGeometry(planetRadius, isLow ? 4 : 5));
  const pPos = planetGeo.attributes.position as THREE.BufferAttribute;
  const pCols = new Float32Array(pPos.count * 3);
  const cClover = new THREE.Color(0xbef264);
  const cMeadow = new THREE.Color(0x65a30d);
  const cDeepMoss = new THREE.Color(0x3f6212);
  const cSand = new THREE.Color(0xf6cf92);
  const cOchre = new THREE.Color(0xd18947);
  const cTerracotta = new THREE.Color(0x914822);
  const cBasalt = new THREE.Color(0x572814);
  const tmpCol = new THREE.Color();

  const craterSpecs: Array<{ dir: THREE.Vector3; angRad: number; depth: number; rim: number }> = [
    { dir: new THREE.Vector3(-0.34, 0.22, 0.91).normalize(), angRad: 0.34, depth: 0.165, rim: 0.068 },
    { dir: new THREE.Vector3(0.55, 0.14, 0.82).normalize(), angRad: 0.26, depth: 0.135, rim: 0.054 },
    { dir: new THREE.Vector3(-0.78, -0.35, 0.52).normalize(), angRad: 0.30, depth: 0.145, rim: 0.058 },
    { dir: new THREE.Vector3(0.18, -0.58, 0.79).normalize(), angRad: 0.28, depth: 0.135, rim: 0.052 },
    { dir: new THREE.Vector3(0.84, 0.08, 0.54).normalize(), angRad: 0.21, depth: 0.105, rim: 0.042 },
    { dir: new THREE.Vector3(-0.12, -0.82, 0.56).normalize(), angRad: 0.24, depth: 0.115, rim: 0.046 },
  ];
  const vertNorm = new THREE.Vector3();

  const samplePlanetSurface = (
    nx: number,
    ny: number,
    nz: number
  ): { bump: number; craterBowlMask: number; craterRimMask: number } => {
    vertNorm.set(nx, ny, nz);
    const crestFlatten = 1 - THREE.MathUtils.smoothstep(ny, 0.60, 0.92);
    let bump =
      (Math.sin(nx * 5.4 + ny * 3.3) * Math.cos(nz * 4.9) * 0.105 +
        Math.sin((nx - nz) * 8.2 + ny * 2.1) * 0.045 +
        Math.cos(nx * 13.5 - nz * 11.2 + ny * 6.4) * 0.018) *
      crestFlatten;

    let craterBowlMask = 0;
    let craterRimMask = 0;
    for (let c = 0; c < craterSpecs.length; c++) {
      const cr = craterSpecs[c];
      const angle = Math.acos(THREE.MathUtils.clamp(vertNorm.dot(cr.dir), -1, 1));
      if (angle < cr.angRad * 1.48) {
        const u = angle / cr.angRad;
        if (u < 1.0) {
          const bowl = Math.cos(u * Math.PI * 0.5);
          bump -= bowl * bowl * cr.depth;
          craterBowlMask = Math.max(craterBowlMask, bowl * bowl);
        }
        const rimBell = Math.exp(-Math.pow((u - 1.02) * 3.8, 2));
        bump += rimBell * cr.rim;
        craterRimMask = Math.max(craterRimMask, rimBell);
      }
    }
    return { bump, craterBowlMask, craterRimMask };
  };

  const sampleSurfacePos = (dir: THREE.Vector3, radialOffset = 0): THREE.Vector3 => {
    const { bump } = samplePlanetSurface(dir.x, dir.y, dir.z);
    return dir.clone().multiplyScalar(planetRadius + bump + radialOffset);
  };

  for (let i = 0; i < pPos.count; i++) {
    const vx = pPos.getX(i);
    const vy = pPos.getY(i);
    const vz = pPos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;

    const { bump, craterBowlMask, craterRimMask } = samplePlanetSurface(nx, ny, nz);
    const r = planetRadius + bump;
    pPos.setXYZ(i, nx * r, ny * r, nz * r);

    // Warm stratified sandstone bands + sunlit ridge dust + rich crater contrast
    const strata = Math.sin(ny * 14.0 + nx * 3.4 - nz * 2.8) * 0.08;
    const tTint = THREE.MathUtils.clamp(0.46 + bump * 4.2 + ny * 0.22 + strata, 0, 1);
    tmpCol
      .copy(cTerracotta)
      .lerp(cOchre, Math.min(1, tTint * 1.18))
      .lerp(cSand, Math.max(0, tTint - 0.28 + craterRimMask * 0.42));
    if (craterBowlMask > 0.04) {
      tmpCol.lerp(cBasalt, craterBowlMask * 0.72);
    }
    // Lush emerald & golden-clover summit meadow cap around Prince & Rose
    const meadowMask = THREE.MathUtils.smoothstep(ny, 0.68, 0.93);
    if (meadowMask > 0.01) {
      const cloverShift = 0.5 + 0.5 * Math.sin(nx * 9.5 + nz * 10.5);
      const meadowShade = cDeepMoss.clone().lerp(cMeadow, 0.55 + cloverShift * 0.45);
      if (ny > 0.85) {
        meadowShade.lerp(cClover, (ny - 0.85) * 2.6 * cloverShift);
      }
      tmpCol.lerp(meadowShade, meadowMask * 0.76);
    }

    pCols[i * 3] = tmpCol.r;
    pCols[i * 3 + 1] = tmpCol.g;
    pCols[i * 3 + 2] = tmpCol.b;
  }
  planetGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
  planetGeo.computeVertexNormals();

  const planetMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0x120904,
      emissiveIntensity: 0.12,
      roughness: 0.9,
      metalness: 0.02,
      fog: false,
    })
  );
  planetMat.onBeforeCompile = (shader) => {
    shader.uniforms.uPlanetTime = { value: 0 };
    planetMat.userData.shader = shader;
    shader.vertexShader =
      `varying vec3 vPlanetLocalPos;\nvarying vec3 vPlanetLocalNorm;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvPlanetLocalPos = position;\nvPlanetLocalNorm = normalize(normal);`
      );
    shader.fragmentShader =
      `varying vec3 vPlanetLocalPos;\nvarying vec3 vPlanetLocalNorm;\nuniform float uPlanetTime;\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float grainA = sin(vPlanetLocalPos.x * 24.0 + vPlanetLocalPos.z * 19.0) * cos(vPlanetLocalPos.y * 22.0);
          float grainB = sin((vPlanetLocalPos.x - vPlanetLocalPos.y) * 41.0 + vPlanetLocalPos.z * 37.0);
          float rockRelief = grainA * 0.055 + grainB * 0.032;
          float meadowPatch = smoothstep(0.68, 0.92, vPlanetLocalNorm.y);
          diffuseColor.rgb *= (1.0 + rockRelief * mix(1.0, 0.45, meadowPatch));`
        );
  };
  const planetMesh = new THREE.Mesh(planetGeo, planetMat);
  planetFloatGroup.add(planetMesh);

  // Subtle Atmospheric Rim softly embracing B-612 only in close-up telescope view
  const planetHaloGeo = trackGeo(new THREE.SphereGeometry(planetRadius * 1.12, 32, 24));
  const planetHaloMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uSunColor: { value: new THREE.Color(0xfcd34d) },
        uTwilightColor: { value: new THREE.Color(0xa78bfa) },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormalV;
        varying vec3 vViewDirV;
        varying vec3 vLocalN;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDirV = normalize(-mvPos.xyz);
          vLocalN = normalize(position);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunColor;
        uniform vec3 uTwilightColor;
        uniform float uTime;
        varying vec3 vNormalV;
        varying vec3 vViewDirV;
        varying vec3 vLocalN;
        void main() {
          float ndotv = clamp(dot(-normalize(vNormalV), normalize(vViewDirV)), 0.0, 1.0);
          float innerGlow = pow(ndotv, 2.8) * smoothstep(0.0, 0.45, ndotv);
          float sunSide = smoothstep(-0.4, 0.75, vLocalN.y * 0.65 - vLocalN.x * 0.45);
          vec3 col = mix(uTwilightColor, uSunColor, sunSide);
          gl_FragColor = vec4(col, innerGlow * 0.11);
        }
      `,
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const planetHalo = new THREE.Mesh(planetHaloGeo, planetHaloMat);
  planetHalo.renderOrder = 5;
  planetHalo.visible = false;
  planetFloatGroup.add(planetHalo);

  // Scattered sandstone boulders & pebbles grounded flush along slopes & crater rims
  const boulderMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa16236,
      emissive: 0x3b1d0a,
      emissiveIntensity: 0.28,
      roughness: 0.92,
      fog: false,
    })
  );
  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.11, 0));
  const boulderSpots: Array<[number, number, number, number]> = [
    [-0.58, 0.42, 0.69, 1.05],
    [0.64, 0.34, 0.68, 0.92],
    [-0.22, -0.18, 0.95, 0.85],
    [0.36, -0.26, 0.89, 1.12],
    [-0.86, 0.14, 0.48, 0.95],
    [0.82, 0.08, 0.56, 0.78],
    [0.04, 0.74, 0.67, 0.66],
    [-0.44, -0.56, 0.70, 0.88],
    [0.62, -0.52, 0.59, 0.82],
  ];
  for (const [rx, ry, rz, sc] of boulderSpots) {
    const rDir = new THREE.Vector3(rx, ry, rz).normalize();
    const rock = new THREE.Mesh(boulderGeo, boulderMat);
    rock.position.copy(sampleSurfacePos(rDir, -0.025));
    rock.scale.set(sc * 1.15, sc * 0.75, sc);
    rock.rotation.set(rx * 2.1, ry * 3.4, rz * 1.7);
    closeUpDetailGroup.add(rock);
  }

  // Soft radial smoke wisp texture for silky fading volcano puffs
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64;
  smokeCanvas.height = 64;
  const smCtx = smokeCanvas.getContext('2d');
  if (smCtx) {
    const smGrad = smCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
    smGrad.addColorStop(0, 'rgba(255, 247, 224, 0.95)');
    smGrad.addColorStop(0.45, 'rgba(253, 230, 178, 0.62)');
    smGrad.addColorStop(0.8, 'rgba(251, 191, 136, 0.18)');
    smGrad.addColorStop(1, 'rgba(251, 191, 136, 0)');
    smCtx.fillStyle = smGrad;
    smCtx.fillRect(0, 0, 64, 64);
  }
  const smokeTex = new THREE.CanvasTexture(smokeCanvas);
  smokeTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(smokeTex);

  // 2. Three Classic Sculpted Miniature Volcanoes (beveled crater rims, glowing magma fissures & wispy smoke)
  const volcanoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c4521,
      emissive: 0x261206,
      emissiveIntensity: 0.36,
      roughness: 0.88,
      fog: false,
    })
  );
  const craterRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c3016,
      emissive: 0x1e0d04,
      emissiveIntensity: 0.28,
      roughness: 0.92,
      fog: false,
    })
  );
  const lavaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      fog: false,
    })
  );
  const emberCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      fog: false,
    })
  );
  const volcanoGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.36, 0.46, 16, 1, false));
  const volcanoLipGeo = trackGeo(new THREE.TorusGeometry(0.152, 0.032, 8, 16));
  volcanoLipGeo.rotateX(Math.PI / 2);
  const craterGlowGeo = trackGeo(new THREE.CircleGeometry(0.13, 14));
  craterGlowGeo.rotateX(-Math.PI / 2);
  const emberCoreGeo = trackGeo(new THREE.CircleGeometry(0.068, 12));
  emberCoreGeo.rotateX(-Math.PI / 2);
  const lavaVeinGeo = trackGeo(
    createTaperedTubeGeo(
      [
        new THREE.Vector3(0.145, 0.34, 0.0),
        new THREE.Vector3(0.205, 0.23, 0.03),
        new THREE.Vector3(0.265, 0.11, -0.02),
      ],
      0.016,
      0.005,
      8,
      6
    )
  );

  const volcanoConfigs: Array<{ dir: [number, number, number]; active: boolean; scale: number }> = [
    { dir: [-0.72, 0.56, 0.41], active: true, scale: 1.06 },
    { dir: [0.14, 0.52, 0.84], active: true, scale: 0.94 },
    { dir: [0.76, 0.44, -0.47], active: false, scale: 0.86 },
  ];

  const smokePuffs: Array<{
    sprite: THREE.Sprite;
    mat: THREE.SpriteMaterial;
    basePos: THREE.Vector3;
    normal: THREE.Vector3;
    phase: number;
    baseScale: number;
  }> = [];

  for (let v = 0; v < volcanoConfigs.length; v++) {
    const cfg = volcanoConfigs[v];
    const dir = new THREE.Vector3(cfg.dir[0], cfg.dir[1], cfg.dir[2]).normalize();
    const { bump } = samplePlanetSurface(dir.x, dir.y, dir.z);
    const vGroup = new THREE.Group();
    vGroup.position.copy(dir).multiplyScalar(planetRadius + bump + 0.02);
    vGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    vGroup.scale.setScalar(cfg.scale);

    const cone = new THREE.Mesh(volcanoGeo, volcanoMat);
    cone.position.y = 0.12;
    vGroup.add(cone);

    const lip = new THREE.Mesh(volcanoLipGeo, craterRimMat);
    lip.position.y = 0.35;
    vGroup.add(lip);

    if (cfg.active) {
      const crater = new THREE.Mesh(craterGlowGeo, lavaMat);
      crater.position.y = 0.345;
      vGroup.add(crater);

      const core = new THREE.Mesh(emberCoreGeo, emberCoreMat);
      core.position.y = 0.352;
      vGroup.add(core);

      // Subtle glowing lava fissures tracing down the volcano cone
      for (let f = 0; f < 2; f++) {
        const vein = new THREE.Mesh(lavaVeinGeo, lavaMat);
        vein.rotation.y = f * 2.4 + v * 1.1;
        vGroup.add(vein);
      }

      // Soft ember aura sprite hovering gently in the crater throat
      const craterAuraMat = trackMat(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: 0xfb923c,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      const craterAura = new THREE.Sprite(craterAuraMat);
      craterAura.position.y = 0.40;
      craterAura.scale.setScalar(0.36);
      vGroup.add(craterAura);

      const tipWorld = dir.clone().multiplyScalar(planetRadius + bump + 0.39 * cfg.scale);
      for (let pIdx = 0; pIdx < 4; pIdx++) {
        const sMat = trackMat(
          new THREE.SpriteMaterial({
            map: smokeTex,
            color: 0xfef3c7,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            fog: false,
          })
        );
        const puff = new THREE.Sprite(sMat);
        puff.position.copy(tipWorld);
        puff.renderOrder = 12;
        closeUpDetailGroup.add(puff);
        smokePuffs.push({
          sprite: puff,
          mat: sMat,
          basePos: tipWorld,
          normal: dir.clone(),
          phase: v * 1.9 + pIdx * 0.25,
          baseScale: 0.24 * cfg.scale,
        });
      }
    } else {
      const cap = new THREE.Mesh(craterGlowGeo, craterRimMat);
      cap.position.y = 0.34;
      vGroup.add(cap);
    }
    closeUpDetailGroup.add(vGroup);
  }

  // Sculpted Baobab Saplings (gnarled branching trunks & layered canopies)
  const sproutStemMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4d3319, emissive: 0x1a0e05, emissiveIntensity: 0.25, roughness: 0.88, fog: false })
  );
  const sproutLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x15803d, emissiveIntensity: 0.38, roughness: 0.68, fog: false })
  );
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.068, 0.36, 8));
  const branchGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.032, 0.18, 7));
  const canopyGeo = trackGeo(new THREE.SphereGeometry(0.115, 9, 8));
  const baobabDirs: Array<[number, number, number, number]> = [
    [-0.92, -0.18, 0.34, 1.05],
    [0.90, -0.22, 0.36, 0.96],
    [-0.54, -0.68, 0.49, 0.88],
  ];
  for (const [bx, by, bz, sc] of baobabDirs) {
    const bDir = new THREE.Vector3(bx, by, bz).normalize();
    const bGroup = new THREE.Group();
    bGroup.position.copy(sampleSurfacePos(bDir, -0.04));
    bGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bDir);
    bGroup.scale.setScalar(sc);

    const trunk = new THREE.Mesh(trunkGeo, sproutStemMat);
    trunk.position.y = 0.16;
    trunk.rotation.z = 0.08;
    bGroup.add(trunk);

    const branchL = new THREE.Mesh(branchGeo, sproutStemMat);
    branchL.position.set(-0.055, 0.33, 0);
    branchL.rotation.z = 0.65;
    bGroup.add(branchL);

    const branchR = new THREE.Mesh(branchGeo, sproutStemMat);
    branchR.position.set(0.055, 0.31, 0.02);
    branchR.rotation.z = -0.6;
    bGroup.add(branchR);

    const puffSpecs: Array<[number, number, number, number]> = [
      [-0.085, 0.40, 0, 0.9],
      [0.09, 0.38, 0.02, 0.85],
      [0.0, 0.44, -0.01, 1.05],
    ];
    for (const [px, py, pz, psc] of puffSpecs) {
      const leaf = new THREE.Mesh(canopyGeo, sproutLeafMat);
      leaf.position.set(px, py, pz);
      leaf.scale.set(1.25 * psc, 0.68 * psc, 1.0 * psc);
      bGroup.add(leaf);
    }
    closeUpDetailGroup.add(bGroup);
  }

  // Varied Glowing Wildflowers (gold, pastel rose & sky-blue) + Stepping-Stone Summit Path
  const flowerBladeGeo = trackGeo(new THREE.ConeGeometry(0.018, 0.11, 5));
  const flowerBloomGeo = trackGeo(new THREE.SphereGeometry(0.028, 7, 7));
  const flowerBloomMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false }));
  const flowerPinkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfda4af, fog: false }));
  const flowerBlueMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, fog: false }));
  const flowerMats = [flowerBloomMat, flowerPinkMat, flowerBlueMat];
  const flowerSpots: Array<[number, number, number, number]> = [
    [-0.14, 0.96, 0.24, 0],
    [0.12, 0.95, 0.28, 1],
    [0.02, 0.92, 0.39, 2],
    [-0.25, 0.91, 0.33, 0],
    [0.32, 0.90, 0.29, 1],
    [-0.53, 0.82, 0.22, 2],
    [0.57, 0.80, 0.20, 0],
    [-0.06, 0.97, 0.22, 1],
    [0.24, 0.93, 0.15, 2],
  ];
  for (const [fx, fy, fz, matIdx] of flowerSpots) {
    const fDir = new THREE.Vector3(fx, fy, fz).normalize();
    const fGroup = new THREE.Group();
    fGroup.position.copy(sampleSurfacePos(fDir, -0.01));
    fGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fDir);
    const blade = new THREE.Mesh(flowerBladeGeo, sproutLeafMat);
    blade.position.y = 0.05;
    fGroup.add(blade);
    const bloom = new THREE.Mesh(flowerBloomGeo, flowerMats[matIdx % flowerMats.length]);
    bloom.position.y = 0.11;
    fGroup.add(bloom);
    closeUpDetailGroup.add(fGroup);
  }

  // Curved Sandstone Stepping-Stone Path bridging the Prince & Rose across the meadow
  const cobbleStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe7d2ad,
      emissive: 0x5c4728,
      emissiveIntensity: 0.25,
      roughness: 0.78,
      fog: false,
    })
  );
  const cobbleGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.102, 0.036, 9));
  const cobbleDirs: Array<[number, number, number, number]> = [
    [-0.22, 0.96, 0.17, 0.95],
    [-0.08, 0.98, 0.18, 1.05],
    [0.06, 0.98, 0.18, 0.90],
    [0.20, 0.96, 0.19, 1.02],
  ];
  for (const [cx, cy, cz, csc] of cobbleDirs) {
    const cDir = new THREE.Vector3(cx, cy, cz).normalize();
    const cobble = new THREE.Mesh(cobbleGeo, cobbleStoneMat);
    cobble.position.copy(sampleSurfacePos(cDir, 0.004));
    cobble.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cDir);
    cobble.scale.set(csc * 1.15, 1.0, csc * 0.82);
    closeUpDetailGroup.add(cobble);
  }

  // Miniature sky-blue watering can ("regador") tucked gently between Prince & Rose
  const canDir = new THREE.Vector3(0.16, 0.94, 0.30).normalize();
  const canGroup = new THREE.Group();
  canGroup.position.copy(sampleSurfacePos(canDir, -0.01));
  canGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), canDir);
  closeUpDetailGroup.add(canGroup);

  const canBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.32, roughness: 0.38, metalness: 0.35, fog: false })
  );
  const canCopperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.85, fog: false })
  );
  const canBodyGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 12));
  const canBody = new THREE.Mesh(canBodyGeo, canBodyMat);
  canBody.position.y = 0.08;
  canGroup.add(canBody);

  const canSpoutGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.026, 0.16, 8));
  const canSpout = new THREE.Mesh(canSpoutGeo, canCopperMat);
  canSpout.position.set(0.10, 0.12, 0.02);
  canSpout.rotation.z = -0.85;
  canGroup.add(canSpout);

  const canRoseHeadGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.036, 8));
  const canRoseHead = new THREE.Mesh(canRoseHeadGeo, canCopperMat);
  canRoseHead.position.set(0.17, 0.17, 0.02);
  canRoseHead.rotation.z = -0.85;
  canGroup.add(canRoseHead);

  const canHandleGeo = trackGeo(new THREE.TorusGeometry(0.065, 0.013, 6, 12, Math.PI * 1.25));
  const canHandle = new THREE.Mesh(canHandleGeo, canCopperMat);
  canHandle.position.set(-0.07, 0.11, 0);
  canHandle.rotation.z = 1.1;
  canGroup.add(canHandle);

  // Iconic Wooden Sheep Crate ("Caixa do Carneirinho" with 3 air holes) resting on the summit meadow
  const crateDir = new THREE.Vector3(-0.24, 0.89, 0.38).normalize();
  const crateGroup = new THREE.Group();
  crateGroup.position.copy(sampleSurfacePos(crateDir, -0.01));
  crateGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), crateDir);
  crateGroup.rotateY(0.32);
  closeUpDetailGroup.add(crateGroup);

  const crateWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb47b44,
      emissive: 0x3b230d,
      emissiveIntensity: 0.28,
      roughness: 0.72,
      fog: false,
    })
  );
  const crateHoleMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1c0f06, fog: false }));
  const crateBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.165, 0.18)), crateWoodMat);
  crateBox.position.y = 0.082;
  crateGroup.add(crateBox);

  const crateSlatsGeo = trackGeo(new THREE.BoxGeometry(0.248, 0.022, 0.188));
  for (const sy of [0.026, 0.146]) {
    const slat = new THREE.Mesh(crateSlatsGeo, canCopperMat);
    slat.position.y = sy;
    crateGroup.add(slat);
  }
  const crateHoleGeo = trackGeo(new THREE.CircleGeometry(0.016, 10));
  for (const hx of [-0.056, 0, 0.056]) {
    const hole = new THREE.Mesh(crateHoleGeo, crateHoleMat);
    hole.position.set(hx, 0.086, 0.092);
    crateGroup.add(hole);
  }

  // Tiny crooked golden star-lantern post beside the Prince with glass cage & warm light halo
  const lanternDir = new THREE.Vector3(-0.66, 0.72, 0.21).normalize();
  const lanternGroup = new THREE.Group();
  lanternGroup.position.copy(sampleSurfacePos(lanternDir, -0.02));
  lanternGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lanternDir);
  closeUpDetailGroup.add(lanternGroup);

  const lanternPostGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.028, 0.56, 8));
  const lanternPost = new THREE.Mesh(lanternPostGeo, canCopperMat);
  lanternPost.position.y = 0.28;
  lanternGroup.add(lanternPost);

  const lanternArmGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6));
  const lanternArm = new THREE.Mesh(lanternArmGeo, canCopperMat);
  lanternArm.position.set(0.06, 0.54, 0);
  lanternArm.rotation.z = -1.2;
  lanternGroup.add(lanternArm);

  const lanternBulbGeo = trackGeo(new THREE.SphereGeometry(0.044, 10, 8));
  const lanternBulb = new THREE.Mesh(lanternBulbGeo, flowerBloomMat);
  lanternBulb.position.set(0.125, 0.47, 0);
  lanternGroup.add(lanternBulb);

  const lanternCapGeo = trackGeo(new THREE.ConeGeometry(0.068, 0.055, 6));
  const lanternCap = new THREE.Mesh(lanternCapGeo, canCopperMat);
  lanternCap.position.set(0.125, 0.53, 0);
  lanternGroup.add(lanternCap);

  const lanternCageGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.045, 0.095, 6, 1, true));
  const lanternCageMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  const lanternCage = new THREE.Mesh(lanternCageGeo, lanternCageMat);
  lanternCage.position.set(0.125, 0.468, 0);
  lanternGroup.add(lanternCage);

  const lanternHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const lanternHaloSprite = new THREE.Sprite(lanternHaloMat);
  lanternHaloSprite.position.set(0.125, 0.47, 0);
  lanternHaloSprite.scale.setScalar(0.38);
  lanternGroup.add(lanternHaloSprite);

  const lanternPointLight = new THREE.PointLight(0xfde047, 3.4, 4.4, 1.5);
  lanternPointLight.position.set(0.125, 0.48, 0);
  lanternGroup.add(lanternPointLight);

  // 3. O Pequeno Príncipe (refined anatomical portrait, royal cape, articulated hands & seamless silk scarf)
  const princeGroup = new THREE.Group();
  const princeDir = new THREE.Vector3(-0.42, 0.89, 0.16).normalize();
  princeGroup.position.copy(sampleSurfacePos(princeDir, -0.025));
  princeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), princeDir);
  closeUpDetailGroup.add(princeGroup);

  // Dedicated Prince Materials (varied PBR sheen & matte contrast)
  const princeCoatMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x15803d, // royal emerald wool
      emissive: 0x064e3b,
      emissiveIntensity: 0.36,
      roughness: 0.58,
      sheen: 0.55,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(0x86efac),
      fog: false,
    })
  );
  const princeCapeOuterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e3a8a, // deep celestial royal navy cloak
      emissive: 0x172554,
      emissiveIntensity: 0.42,
      roughness: 0.52,
      sheen: 0.72,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0x93c5fd),
      side: THREE.FrontSide,
      fog: false,
    })
  );
  const princeCapeInnerMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c, // royal crimson satin lining
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.38,
      roughness: 0.42,
      sheen: 0.8,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0xfca5a5),
      side: THREE.BackSide,
      fog: false,
    })
  );
  const princeLapelCreamMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfefce8, // ivory tunic vest & cuffs
      emissive: 0x57534e,
      emissiveIntensity: 0.22,
      roughness: 0.54,
      fog: false,
    })
  );
  const princeCrimsonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626, // rich ruby crimson trim
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.36,
      roughness: 0.48,
      fog: false,
    })
  );
  const princeGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.46,
      roughness: 0.22,
      metalness: 0.9,
      fog: false,
    })
  );
  const princeTrouserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x475569,
      emissiveIntensity: 0.22,
      roughness: 0.65,
      fog: false,
    })
  );
  const princeBootMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x090d16,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.14,
      fog: false,
    })
  );
  const princeBootCuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x334155,
      emissiveIntensity: 0.2,
      roughness: 0.55,
      fog: false,
    })
  );
  const princeSkinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde4cf, // warm peachy porcelain
      emissive: 0x7c4a2d,
      emissiveIntensity: 0.22,
      roughness: 0.66,
      fog: false,
    })
  );
  const princeBlushMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      fog: false,
    })
  );
  const princeHairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047, // sunny golden locks
      emissive: 0xd97706,
      emissiveIntensity: 0.46,
      roughness: 0.44,
      fog: false,
    })
  );
  const princeHairHighlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a, // bright starlight highlights
      emissive: 0xeab308,
      emissiveIntensity: 0.5,
      roughness: 0.4,
      fog: false,
    })
  );
  const princeScarfMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.46,
      roughness: 0.42,
      sheen: 0.85,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(0xfef9c3),
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  const princeEyebrowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x92400e, fog: false }));
  const princeLashMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x451a03, fog: false }));
  const princeMouthMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xbe123c, fog: false }));
  const princeLowerLipMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfb7185, fog: false }));
  const woodStoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x78350f,
      emissive: 0x451a03,
      emissiveIntensity: 0.3,
      roughness: 0.58,
      fog: false,
    })
  );

  // Procedural Iris CanvasTexture for luminous depth inside the Prince's eyes
  const irisCanvas = document.createElement('canvas');
  irisCanvas.width = 128;
  irisCanvas.height = 128;
  const iCtx = irisCanvas.getContext('2d')!;
  const irisGrad = iCtx.createRadialGradient(64, 64, 12, 64, 64, 62);
  irisGrad.addColorStop(0.0, '#020617');
  irisGrad.addColorStop(0.32, '#020617');
  irisGrad.addColorStop(0.36, '#0369a1');
  irisGrad.addColorStop(0.68, '#38bdf8');
  irisGrad.addColorStop(0.92, '#0c4a6e');
  irisGrad.addColorStop(1.0, '#082f49');
  iCtx.fillStyle = irisGrad;
  iCtx.fillRect(0, 0, 128, 128);
  // Delicate iris starburst fibers
  iCtx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
  iCtx.lineWidth = 2;
  for (let r = 0; r < 18; r++) {
    const ang = (r / 18) * Math.PI * 2;
    iCtx.beginPath();
    iCtx.moveTo(64 + Math.cos(ang) * 24, 64 + Math.sin(ang) * 24);
    iCtx.lineTo(64 + Math.cos(ang) * 54, 64 + Math.sin(ang) * 54);
    iCtx.stroke();
  }
  // Dual storybook starlight catchlights
  iCtx.fillStyle = '#ffffff';
  iCtx.beginPath();
  iCtx.arc(46, 44, 11, 0, Math.PI * 2);
  iCtx.fill();
  iCtx.beginPath();
  iCtx.arc(78, 76, 5.5, 0, Math.PI * 2);
  iCtx.fill();
  const irisTex = new THREE.CanvasTexture(irisCanvas);
  irisTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(irisTex);

  const princeIrisTexMat = trackMat(
    new THREE.MeshBasicMaterial({ map: irisTex, fog: false })
  );

  // A Cadeirinha do Pôr do Sol (The Little Prince's classic turned-wood sunset stool)
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(-0.30, 0, -0.17);
  stoolGroup.rotation.y = 0.35;
  princeGroup.add(stoolGroup);

  const stoolSeatGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.215),
        new THREE.Vector2(0.118, 0.215),
        new THREE.Vector2(0.128, 0.228),
        new THREE.Vector2(0.122, 0.244),
        new THREE.Vector2(0.0, 0.244),
      ],
      18
    )
  );
  const stoolSeat = new THREE.Mesh(stoolSeatGeo, woodStoolMat);
  stoolGroup.add(stoolSeat);

  const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.017, 0.22, 8));
  for (let l = 0; l < 4; l++) {
    const a = (l * Math.PI) / 2 + Math.PI / 4;
    const leg = new THREE.Mesh(stoolLegGeo, woodStoolMat);
    leg.position.set(Math.cos(a) * 0.088, 0.11, Math.sin(a) * 0.088);
    leg.rotation.z = Math.cos(a) * 0.14;
    leg.rotation.x = Math.sin(a) * -0.14;
    stoolGroup.add(leg);
  }
  const stoolRungGeo = trackGeo(new THREE.TorusGeometry(0.084, 0.009, 6, 14));
  stoolRungGeo.rotateX(Math.PI / 2);
  const stoolRung = new THREE.Mesh(stoolRungGeo, woodStoolMat);
  stoolRung.position.y = 0.092;
  stoolGroup.add(stoolRung);

  // Prince Legs & Sculpted Cavalier Boots with distinct heels, contoured calves, folded cuffs & buckles
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.053, 0.20, 6, 10));
  const bootShaftGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.048, 0.018),
        new THREE.Vector2(0.051, 0.075),
        new THREE.Vector2(0.060, 0.145),
        new THREE.Vector2(0.074, 0.176),
        new THREE.Vector2(0.064, 0.186),
        new THREE.Vector2(0.050, 0.172),
      ],
      14
    )
  );
  const bootCuffGeo = trackGeo(new THREE.TorusGeometry(0.066, 0.015, 7, 14));
  bootCuffGeo.rotateX(Math.PI / 2);
  const bootToeGeo = trackGeo(new THREE.CapsuleGeometry(0.042, 0.072, 6, 10));
  bootToeGeo.rotateX(Math.PI / 2);
  const bootHeelGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.028, 0.052));
  const bootSoleGeo = trackGeo(new THREE.CapsuleGeometry(0.044, 0.084, 4, 8));
  bootSoleGeo.rotateX(Math.PI / 2);
  const bootBuckleGeo = trackGeo(new THREE.TorusGeometry(0.020, 0.0055, 5, 10));

  for (const side of [-1, 1]) {
    const legRoot = new THREE.Group();
    legRoot.position.set(side * 0.082, 0, side === 1 ? 0.026 : -0.016);
    legRoot.rotation.y = side * 0.11;
    princeGroup.add(legRoot);

    const leg = new THREE.Mesh(legGeo, princeTrouserMat);
    leg.position.set(0, 0.265, 0);
    legRoot.add(leg);

    const shaft = new THREE.Mesh(bootShaftGeo, princeBootMat);
    shaft.position.set(0, 0.016, 0);
    legRoot.add(shaft);

    const cuff = new THREE.Mesh(bootCuffGeo, princeBootCuffMat);
    cuff.position.set(0, 0.182, 0);
    legRoot.add(cuff);

    const toe = new THREE.Mesh(bootToeGeo, princeBootMat);
    toe.position.set(0, 0.040, 0.036);
    toe.scale.set(0.92, 0.74, 1.0);
    legRoot.add(toe);

    const heel = new THREE.Mesh(bootHeelGeo, princeBootMat);
    heel.position.set(0, 0.014, -0.020);
    legRoot.add(heel);

    const sole = new THREE.Mesh(bootSoleGeo, princeGoldMat);
    sole.position.set(0, 0.012, 0.032);
    sole.scale.set(0.96, 0.30, 1.0);
    legRoot.add(sole);

    const buckle = new THREE.Mesh(bootBuckleGeo, princeGoldMat);
    buckle.position.set(0, 0.105, 0.062);
    legRoot.add(buckle);
  }

  // Upper body + tailored boyish princely silhouette & flowing royal cape
  const princeTorso = new THREE.Group();
  princeTorso.position.set(0, 0.355, 0);
  princeTorso.rotation.y = 0.15;
  princeGroup.add(princeTorso);

  // Sleek tailored LatheGeometry princely tunic-coat (natural boyish waist & subtle flared coattail)
  const coatLatheGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.214, 0.0),
        new THREE.Vector2(0.194, 0.075),
        new THREE.Vector2(0.160, 0.17),
        new THREE.Vector2(0.126, 0.27),
        new THREE.Vector2(0.138, 0.38),
        new THREE.Vector2(0.152, 0.49),
        new THREE.Vector2(0.128, 0.555),
        new THREE.Vector2(0.080, 0.575),
      ],
      20
    )
  );
  const coatBody = new THREE.Mesh(coatLatheGeo, princeCoatMat);
  princeTorso.add(coatBody);

  // Flowing Asymmetric Royal Starlight Shoulder Cape (swept gracefully around back & left hip)
  const capeCols = 14;
  const capeRows = 12;
  const capePos = new Float32Array((capeCols + 1) * (capeRows + 1) * 3);
  const capeIdx: number[] = [];
  for (let r = 0; r <= capeRows; r++) {
    const v = r / capeRows; // 0 = shoulder collar, 1 = sweeping lower cloak hem
    const y = 0.545 - v * 0.62;
    const radZ = 0.115 + Math.pow(v, 0.85) * 0.185;
    const flareX = 0.175 + Math.pow(v, 0.9) * 0.215;
    for (let c = 0; c <= capeCols; c++) {
      const u = c / capeCols; // 0..1 spanning left shoulder -> across back -> right shoulder
      const ang = THREE.MathUtils.lerp(-Math.PI * 0.62, Math.PI * 0.62, u);
      const foldWave = Math.sin(u * Math.PI * 5.0) * 0.018 * Math.pow(v, 1.15);
      // Slight romantic breeze sweep toward -X
      const windDrift = -Math.pow(v, 1.35) * 0.075;
      const idx = r * (capeCols + 1) + c;
      capePos[idx * 3] = Math.sin(ang) * flareX + windDrift;
      capePos[idx * 3 + 1] = y + Math.abs(Math.sin(ang)) * 0.025 * (1 - v);
      capePos[idx * 3 + 2] = -Math.cos(ang) * radZ - foldWave - 0.025;
    }
  }
  for (let r = 0; r < capeRows; r++) {
    for (let c = 0; c < capeCols; c++) {
      const a = r * (capeCols + 1) + c;
      const b = a + 1;
      const c1 = (r + 1) * (capeCols + 1) + c;
      const d = c1 + 1;
      capeIdx.push(a, b, d, a, d, c1);
    }
  }
  const capeGeo = trackGeo(new THREE.BufferGeometry());
  capeGeo.setAttribute('position', new THREE.BufferAttribute(capePos, 3));
  capeGeo.setIndex(capeIdx);
  capeGeo.computeVertexNormals();
  const capeOuterMesh = new THREE.Mesh(capeGeo, princeCapeOuterMat);
  princeTorso.add(capeOuterMesh);

  // Inner crimson satin lining rendered on BackSide of the exact same cape geometry (zero z-fighting)
  const capeInnerMesh = new THREE.Mesh(capeGeo, princeCapeInnerMat);
  princeTorso.add(capeInnerMesh);

  // Subtle ivory vest peeking cleanly at the front V-opening
  const vestShape = new THREE.Shape();
  vestShape.moveTo(0, 0.0);
  vestShape.lineTo(0.052, 0.23);
  vestShape.lineTo(-0.052, 0.23);
  vestShape.closePath();
  const vestGeo = trackGeo(
    new THREE.ExtrudeGeometry(vestShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  const vestMesh = new THREE.Mesh(vestGeo, princeLapelCreamMat);
  vestMesh.position.set(0, 0.30, 0.130);
  princeTorso.add(vestMesh);

  // Sculpted high standing collar around the neck
  const standCollarGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.104, 0.052, 16, 1, true));
  const standCollar = new THREE.Mesh(standCollarGeo, princeCoatMat);
  standCollar.position.set(0, 0.562, 0);
  princeTorso.add(standCollar);

  const coatHemGeo = trackGeo(new THREE.TorusGeometry(0.212, 0.011, 7, 24));
  coatHemGeo.rotateX(Math.PI / 2);
  const coatHem = new THREE.Mesh(coatHemGeo, princeCrimsonMat);
  coatHem.position.y = 0.008;
  princeTorso.add(coatHem);

  // Sculpted beveled triangular folded lapels (crimson satin + ivory trim)
  const lapelShape = new THREE.Shape();
  lapelShape.moveTo(0, 0);
  lapelShape.lineTo(0.064, 0.22);
  lapelShape.lineTo(0.016, 0.235);
  lapelShape.lineTo(-0.010, 0.02);
  lapelShape.closePath();
  const lapelExtrudeGeo = trackGeo(
    new THREE.ExtrudeGeometry(lapelShape, {
      depth: 0.011,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  for (const side of [-1, 1]) {
    const lapelPivot = new THREE.Group();
    lapelPivot.position.set(side * 0.014, 0.30, 0.138);
    lapelPivot.scale.x = side;
    lapelPivot.rotation.y = side * 0.26;
    lapelPivot.rotation.x = -0.06;
    princeTorso.add(lapelPivot);

    const lapelMain = new THREE.Mesh(lapelExtrudeGeo, princeCrimsonMat);
    lapelPivot.add(lapelMain);

    const lapelTrim = new THREE.Mesh(lapelExtrudeGeo, princeLapelCreamMat);
    lapelTrim.scale.set(1.07, 1.02, 0.7);
    lapelTrim.position.set(0.004, -0.002, -0.006);
    lapelPivot.add(lapelTrim);
  }

  // Sculpted 5-pointed Golden Star Clasp at the collar
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 0.034 : 0.015;
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else starShape.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  starShape.closePath();
  const starBroochGeo = trackGeo(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
    })
  );
  const starBrooch = new THREE.Mesh(starBroochGeo, princeGoldMat);
  starBrooch.position.set(0, 0.532, 0.144);
  princeTorso.add(starBrooch);

  // Double-breasted gilded tunic buttons
  const buttonGeo = trackGeo(new THREE.SphereGeometry(0.012, 8, 8));
  for (let b = 0; b < 3; b++) {
    for (const bx of [-0.038, 0.038]) {
      const btn = new THREE.Mesh(buttonGeo, princeGoldMat);
      btn.position.set(bx, 0.44 - b * 0.056, 0.138);
      princeTorso.add(btn);
    }
  }

  // Crimson waist sash + sculpted ornate gold frame buckle
  const beltGeo = trackGeo(new THREE.CylinderGeometry(0.136, 0.138, 0.048, 20));
  const belt = new THREE.Mesh(beltGeo, princeCrimsonMat);
  belt.position.y = 0.27;
  princeTorso.add(belt);

  const beltFrameGeo = trackGeo(new THREE.TorusGeometry(0.030, 0.0075, 6, 12));
  const beltBuckle = new THREE.Mesh(beltFrameGeo, princeGoldMat);
  beltBuckle.position.set(0, 0.27, 0.140);
  beltBuckle.scale.set(1.16, 0.90, 0.85);
  princeTorso.add(beltBuckle);

  // Sculpted crescent shoulder epaulettes with bullion fringe tassels
  const epauletteGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.068, 6, 10));
  epauletteGeo.rotateZ(Math.PI / 2);
  const epauletteRimGeo = trackGeo(new THREE.TorusGeometry(0.034, 0.0085, 6, 12));
  epauletteRimGeo.rotateX(Math.PI / 2);
  const epauletteFringeGeo = trackGeo(new THREE.ConeGeometry(0.010, 0.038, 6));
  for (const side of [-1, 1]) {
    const epGroup = new THREE.Group();
    epGroup.position.set(side * 0.158, 0.525, 0);
    epGroup.rotation.z = side * -0.22;
    princeTorso.add(epGroup);

    const pad = new THREE.Mesh(epauletteGeo, princeGoldMat);
    pad.scale.set(1.0, 0.46, 1.15);
    epGroup.add(pad);

    const rim = new THREE.Mesh(epauletteRimGeo, princeGoldMat);
    rim.position.set(side * 0.036, 0.0, 0);
    epGroup.add(rim);

    for (let f = -1; f <= 1; f++) {
      const fringe = new THREE.Mesh(epauletteFringeGeo, princeGoldMat);
      fringe.position.set(side * 0.058, -0.024, f * 0.020);
      fringe.rotation.z = side * 0.18;
      epGroup.add(fringe);
    }
  }

  // Braided golden aiguillette cord draping gracefully across right chest
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.165, 0.512, 0.02),
    new THREE.Vector3(0.136, 0.405, 0.136),
    new THREE.Vector3(0.038, 0.455, 0.146),
  ]);
  const cordGeo = trackGeo(new THREE.TubeGeometry(cordCurve, 14, 0.008, 7, false));
  const aiguilletteCord = new THREE.Mesh(cordGeo, princeGoldMat);
  princeTorso.add(aiguilletteCord);

  // Miniature ceremonial dress sword at left hip with curved knuckle-bow guard
  const swordGroup = new THREE.Group();
  swordGroup.position.set(-0.175, 0.25, 0.015);
  swordGroup.rotation.set(0.55, 0, 0.18);
  princeTorso.add(swordGroup);

  const scabbardGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.0065, 0.35, 8));
  const scabbard = new THREE.Mesh(scabbardGeo, princeBootMat);
  scabbard.position.y = -0.145;
  swordGroup.add(scabbard);

  const scabbardChapeGeo = trackGeo(new THREE.ConeGeometry(0.010, 0.038, 8));
  scabbardChapeGeo.rotateX(Math.PI);
  const scabbardChape = new THREE.Mesh(scabbardChapeGeo, princeGoldMat);
  scabbardChape.position.y = -0.325;
  swordGroup.add(scabbardChape);

  const guardBowGeo = trackGeo(new THREE.TorusGeometry(0.036, 0.0065, 6, 12, Math.PI * 1.1));
  const swordGuard = new THREE.Mesh(guardBowGeo, princeGoldMat);
  swordGuard.position.set(0, 0.078, 0.011);
  swordGuard.rotation.y = Math.PI / 2;
  swordGuard.rotation.z = -Math.PI * 0.55;
  swordGroup.add(swordGuard);

  const crossGuardGeo = trackGeo(new THREE.CapsuleGeometry(0.0065, 0.052, 4, 6));
  crossGuardGeo.rotateZ(Math.PI / 2);
  const crossGuard = new THREE.Mesh(crossGuardGeo, princeGoldMat);
  crossGuard.position.y = 0.038;
  swordGroup.add(crossGuard);

  const hiltGeo = trackGeo(new THREE.CylinderGeometry(0.010, 0.010, 0.068, 8));
  const swordHilt = new THREE.Mesh(hiltGeo, princeGoldMat);
  swordHilt.position.y = 0.076;
  swordGroup.add(swordHilt);

  const pommelGeo = trackGeo(new THREE.SphereGeometry(0.017, 8, 8));
  const swordPommel = new THREE.Mesh(pommelGeo, princeGoldMat);
  swordPommel.position.y = 0.116;
  swordGroup.add(swordPommel);

  // Articulated Arms (upper sleeve + elbow + forearm + crimson-trimmed ivory cuff + expressive multi-finger hand)
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.041, 0.115, 6, 8));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.105, 6, 8));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.040, 0.034, 12));
  const cuffTrimGeo = trackGeo(new THREE.TorusGeometry(0.046, 0.0055, 6, 12));
  cuffTrimGeo.rotateX(Math.PI / 2);
  const palmGeo = trackGeo(new THREE.SphereGeometry(0.033, 10, 8));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.010, 0.022, 4, 6));
  const fingerGeo = trackGeo(new THREE.CapsuleGeometry(0.0075, 0.024, 4, 6));

  const buildPrinceArm = (side: -1 | 1) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.165, 0.492, 0.01);
    princeTorso.add(shoulderPivot);

    const upperArm = new THREE.Mesh(upperArmGeo, princeCoatMat);
    upperArm.position.y = -0.072;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.145, 0);
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(forearmGeo, princeCoatMat);
    forearm.position.y = -0.065;
    elbowPivot.add(forearm);

    const cuff = new THREE.Mesh(cuffGeo, princeLapelCreamMat);
    cuff.position.y = -0.125;
    elbowPivot.add(cuff);

    const cuffBraid = new THREE.Mesh(cuffTrimGeo, princeGoldMat);
    cuffBraid.position.y = -0.112;
    elbowPivot.add(cuffBraid);

    const handGroup = new THREE.Group();
    handGroup.position.y = -0.156;
    elbowPivot.add(handGroup);

    const palm = new THREE.Mesh(palmGeo, princeSkinMat);
    palm.scale.set(0.84, 1.05, 0.56);
    handGroup.add(palm);

    const thumb = new THREE.Mesh(thumbGeo, princeSkinMat);
    thumb.position.set(-side * 0.024, 0.006, 0.018);
    thumb.rotation.z = side * 0.52;
    thumb.rotation.x = 0.48;
    handGroup.add(thumb);

    // 4 softly curved individual fingers for expressive storytelling hand silhouette
    for (let f = 0; f < 4; f++) {
      const fMesh = new THREE.Mesh(fingerGeo, princeSkinMat);
      const uF = (f - 1.5) * 0.013;
      const lenScale = f === 1 ? 1.08 : f === 3 ? 0.84 : 0.96;
      fMesh.position.set(uF, -0.026 * lenScale, 0.008);
      fMesh.scale.set(1, lenScale, 1);
      fMesh.rotation.x = 0.35 + f * 0.08;
      handGroup.add(fMesh);
    }

    return { shoulderPivot, elbowPivot };
  };

  const { shoulderPivot: princeLeftArmPivot, elbowPivot: princeLeftElbowPivot } = buildPrinceArm(-1);
  princeLeftArmPivot.rotation.set(0.14, 0, -0.20);
  princeLeftElbowPivot.rotation.set(-0.32, 0, 0.15);

  const { shoulderPivot: princeRightArmPivot, elbowPivot: princeRightElbowPivot } = buildPrinceArm(1);
  princeRightArmPivot.rotation.set(-0.24, 0, 0.24);
  princeRightElbowPivot.rotation.set(-0.42, 0, -0.12);

  // Delicate Neck & Single-Piece Sculpted Storybook Portrait Head
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.064, 0.11, 14));
  const neckMesh = new THREE.Mesh(neckGeo, princeSkinMat);
  neckMesh.position.set(0, 0.60, 0);
  princeTorso.add(neckMesh);

  const princeHead = new THREE.Group();
  princeHead.position.set(0, 0.725, 0.01);
  princeTorso.add(princeHead);

  const sculptedHeadGeo = trackGeo(createSculptedPrinceHeadGeo(0.205));
  const headMesh = new THREE.Mesh(sculptedHeadGeo, princeSkinMat);
  princeHead.add(headMesh);

  // Contoured outer ears with inner helix cavity shadow
  const earGeo = trackGeo(new THREE.SphereGeometry(0.034, 10, 8));
  const earInnerGeo = trackGeo(new THREE.SphereGeometry(0.018, 8, 6));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, princeSkinMat);
    ear.position.set(side * 0.192, -0.016, -0.012);
    ear.scale.set(0.48, 0.96, 0.72);
    princeHead.add(ear);

    const earInner = new THREE.Mesh(earInnerGeo, princeBlushMat);
    earInner.position.set(side * 0.198, -0.016, -0.008);
    earInner.scale.set(0.32, 0.72, 0.55);
    princeHead.add(earInner);
  }

  // Sculpted delicate storybook nose (bridge + soft rounded tip)
  const noseBridgeGeo = trackGeo(new THREE.ConeGeometry(0.016, 0.048, 8));
  const noseBridge = new THREE.Mesh(noseBridgeGeo, princeSkinMat);
  noseBridge.position.set(0, -0.008, 0.194);
  noseBridge.rotation.x = 0.28;
  noseBridge.scale.set(0.85, 1.0, 1.18);
  princeHead.add(noseBridge);

  const noseTipGeo = trackGeo(new THREE.SphereGeometry(0.0155, 8, 8));
  const noseTip = new THREE.Mesh(noseTipGeo, princeSkinMat);
  noseTip.position.set(0, -0.025, 0.204);
  noseTip.scale.set(1.06, 0.86, 0.95);
  princeHead.add(noseTip);

  const blushGeo = trackGeo(new THREE.SphereGeometry(0.034, 8, 8));
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(blushGeo, princeBlushMat);
    blush.position.set(side * 0.098, -0.046, 0.168);
    blush.scale.set(1.24, 0.72, 0.42);
    princeHead.add(blush);
  }

  // Expressive Eyes nestled naturally in the sculpted eye sockets
  const eyeScleraGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 10));
  const eyeIrisDiscGeo = trackGeo(new THREE.CircleGeometry(0.022, 16));
  const upperLashGeo = trackGeo(new THREE.TorusGeometry(0.033, 0.0042, 6, 12, Math.PI * 0.85));
  const eyelidGeo = trackGeo(new THREE.SphereGeometry(0.035, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.54));
  const princeEyePivots: THREE.Group[] = [];

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.068, 0.018, 0.168);
    eyeGroup.rotation.y = side * 0.18;
    princeHead.add(eyeGroup);

    const eyeSclera = new THREE.Mesh(eyeScleraGeo, princeTrouserMat);
    eyeSclera.scale.set(1.02, 1.12, 0.56);
    eyeGroup.add(eyeSclera);

    const eyeIris = new THREE.Mesh(eyeIrisDiscGeo, princeIrisTexMat);
    eyeIris.position.z = 0.0185;
    eyeGroup.add(eyeIris);

    const lash = new THREE.Mesh(upperLashGeo, princeLashMat);
    lash.position.set(0, 0.004, 0.010);
    lash.rotation.z = Math.PI * 0.075;
    eyeGroup.add(lash);

    const eyelid = new THREE.Mesh(eyelidGeo, princeSkinMat);
    eyelid.scale.set(1.06, 1.14, 0.62);
    eyelid.rotation.x = -0.44;
    eyeGroup.add(eyelid);
    princeEyePivots.push(eyeGroup);
  }

  // Arched thoughtful golden-brown eyebrows
  const browGeo = trackGeo(new THREE.TorusGeometry(0.033, 0.0052, 5, 12, Math.PI * 0.68));
  browGeo.rotateZ(Math.PI);
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(browGeo, princeEyebrowMat);
    brow.position.set(side * 0.070, 0.064, 0.178);
    brow.rotation.y = side * 0.28;
    brow.rotation.z = side * -0.14;
    princeHead.add(brow);
  }

  // Gentle warm storybook smile + subtle lower lip curve
  const smileGeo = trackGeo(new THREE.TorusGeometry(0.029, 0.0052, 6, 14, Math.PI * 0.72));
  const smile = new THREE.Mesh(smileGeo, princeMouthMat);
  smile.position.set(0, -0.068, 0.180);
  smile.rotation.z = Math.PI * 1.14;
  princeHead.add(smile);

  const lowerLipGeo = trackGeo(new THREE.CapsuleGeometry(0.0048, 0.018, 4, 6));
  lowerLipGeo.rotateZ(Math.PI / 2);
  const lowerLip = new THREE.Mesh(lowerLipGeo, princeLowerLipMat);
  lowerLip.position.set(0, -0.098, 0.178);
  princeHead.add(lowerLip);

  // Sculpted Wind-Swept Golden Hair Crown (ribbon-flattened curls inspired by Saint-Exupéry)
  const hairCapGeo = trackGeo(new THREE.SphereGeometry(0.210, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.68));
  const hairCap = new THREE.Mesh(hairCapGeo, princeHairMat);
  hairCap.position.set(0, 0.018, -0.016);
  hairCap.rotation.x = -0.28;
  hairCap.scale.set(1.01, 1.03, 1.02);
  princeHead.add(hairCap);

  const lockConfigs: Array<{ pts: THREE.Vector3[]; r0: number; r1: number; hl: boolean; flat?: number }> = [
    // Swooping layered brow fringe waves
    {
      pts: [
        new THREE.Vector3(0.04, 0.22, 0.08),
        new THREE.Vector3(-0.045, 0.185, 0.175),
        new THREE.Vector3(-0.125, 0.122, 0.178),
      ],
      r0: 0.066,
      r1: 0.012,
      hl: true,
      flat: 0.56,
    },
    {
      pts: [
        new THREE.Vector3(0.095, 0.20, 0.085),
        new THREE.Vector3(0.035, 0.178, 0.182),
        new THREE.Vector3(-0.025, 0.125, 0.198),
      ],
      r0: 0.062,
      r1: 0.010,
      hl: false,
      flat: 0.54,
    },
    {
      pts: [
        new THREE.Vector3(0.145, 0.17, 0.045),
        new THREE.Vector3(0.132, 0.142, 0.148),
        new THREE.Vector3(0.082, 0.105, 0.186),
      ],
      r0: 0.056,
      r1: 0.010,
      hl: true,
      flat: 0.56,
    },
    {
      pts: [
        new THREE.Vector3(-0.08, 0.205, 0.075),
        new THREE.Vector3(-0.145, 0.162, 0.142),
        new THREE.Vector3(-0.175, 0.095, 0.155),
      ],
      r0: 0.056,
      r1: 0.012,
      hl: false,
      flat: 0.58,
    },
    // Iconic wind-tossed Saint-Exupéry crown cowlicks curving skyward
    {
      pts: [
        new THREE.Vector3(-0.02, 0.215, 0.015),
        new THREE.Vector3(-0.09, 0.295, 0.03),
        new THREE.Vector3(-0.175, 0.305, -0.025),
      ],
      r0: 0.060,
      r1: 0.010,
      hl: true,
      flat: 0.52,
    },
    {
      pts: [
        new THREE.Vector3(0.04, 0.215, -0.005),
        new THREE.Vector3(0.09, 0.288, -0.02),
        new THREE.Vector3(0.035, 0.312, -0.09),
      ],
      r0: 0.058,
      r1: 0.010,
      hl: false,
      flat: 0.54,
    },
    {
      pts: [
        new THREE.Vector3(0.10, 0.19, -0.03),
        new THREE.Vector3(0.165, 0.245, -0.055),
        new THREE.Vector3(0.215, 0.225, -0.105),
      ],
      r0: 0.054,
      r1: 0.011,
      hl: true,
      flat: 0.54,
    },
    {
      pts: [
        new THREE.Vector3(-0.01, 0.195, -0.08),
        new THREE.Vector3(-0.08, 0.245, -0.155),
        new THREE.Vector3(-0.165, 0.232, -0.205),
      ],
      r0: 0.064,
      r1: 0.012,
      hl: true,
      flat: 0.56,
    },
    // Side temple curls curving softly in front of/behind ears
    {
      pts: [
        new THREE.Vector3(-0.145, 0.155, 0.055),
        new THREE.Vector3(-0.195, 0.095, 0.072),
        new THREE.Vector3(-0.202, 0.012, 0.052),
      ],
      r0: 0.052,
      r1: 0.012,
      hl: false,
      flat: 0.60,
    },
    {
      pts: [
        new THREE.Vector3(0.148, 0.155, 0.05),
        new THREE.Vector3(0.198, 0.095, 0.068),
        new THREE.Vector3(0.202, 0.012, 0.048),
      ],
      r0: 0.052,
      r1: 0.012,
      hl: false,
      flat: 0.60,
    },
    // Back-of-head layered tousled waves
    {
      pts: [
        new THREE.Vector3(-0.12, 0.12, -0.14),
        new THREE.Vector3(-0.165, 0.045, -0.175),
        new THREE.Vector3(-0.185, -0.04, -0.155),
      ],
      r0: 0.066,
      r1: 0.015,
      hl: true,
      flat: 0.58,
    },
    {
      pts: [
        new THREE.Vector3(0.12, 0.12, -0.14),
        new THREE.Vector3(0.165, 0.045, -0.175),
        new THREE.Vector3(0.185, -0.04, -0.155),
      ],
      r0: 0.066,
      r1: 0.015,
      hl: false,
      flat: 0.58,
    },
    {
      pts: [
        new THREE.Vector3(0.0, 0.14, -0.17),
        new THREE.Vector3(-0.02, 0.05, -0.21),
        new THREE.Vector3(-0.05, -0.045, -0.19),
      ],
      r0: 0.074,
      r1: 0.016,
      hl: false,
      flat: 0.58,
    },
  ];
  for (const lc of lockConfigs) {
    const lockGeo = trackGeo(createSweptHairLockGeo(lc.pts, lc.r0, lc.r1, 11, 8, lc.flat ?? 0.58));
    const lockMesh = new THREE.Mesh(
      lockGeo,
      lc.hl ? princeHairHighlightMat : princeHairMat
    );
    princeHead.add(lockMesh);
  }

  // Iconic Seamless Continuous Golden Silk Scarf (single sculpted cloth strip + fringe, zero capsule seams!)
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.126, 0.042, 12, 24));
  collarGeo.rotateX(Math.PI / 2);
  const scarfCollar = new THREE.Mesh(collarGeo, princeScarfMat);
  scarfCollar.position.set(0, 0.562, 0.005);
  scarfCollar.scale.set(1.06, 0.88, 1.04);
  princeTorso.add(scarfCollar);

  const knotGeo = trackGeo(new THREE.SphereGeometry(0.048, 12, 10));
  const scarfKnot = new THREE.Mesh(knotGeo, princeScarfMat);
  scarfKnot.position.set(-0.068, 0.542, 0.122);
  scarfKnot.scale.set(1.25, 0.85, 0.78);
  princeTorso.add(scarfKnot);

  // Short front drape tail tucked neatly across chest
  const frontDrapeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.535, 0.128),
    new THREE.Vector3(-0.050, 0.44, 0.158),
    new THREE.Vector3(-0.032, 0.35, 0.156),
  ]);
  const frontDrapeGeo = trackGeo(new THREE.TubeGeometry(frontDrapeCurve, 12, 0.025, 7, false));
  const frontDrape = new THREE.Mesh(frontDrapeGeo, princeScarfMat);
  frontDrape.scale.set(1.32, 1.0, 0.42);
  princeTorso.add(frontDrape);

  // Continuous 18x4 Silk Scarf Ribbon Geometry updated smoothly every frame (zero GC!)
  const SCARF_SEGS_U = 18;
  const SCARF_SEGS_V = 4;
  const scarfCols = SCARF_SEGS_U + 1;
  const scarfRows = SCARF_SEGS_V + 1;
  const scarfPositions = new Float32Array(scarfCols * scarfRows * 3);
  const scarfIndices: number[] = [];
  for (let iu = 0; iu < SCARF_SEGS_U; iu++) {
    for (let iv = 0; iv < SCARF_SEGS_V; iv++) {
      const a = iu * scarfRows + iv;
      const b = (iu + 1) * scarfRows + iv;
      const c = iu * scarfRows + (iv + 1);
      const d = (iu + 1) * scarfRows + (iv + 1);
      scarfIndices.push(a, b, d, a, d, c);
    }
  }
  const scarfRibbonGeo = trackGeo(new THREE.BufferGeometry());
  const scarfPosAttr = new THREE.BufferAttribute(scarfPositions, 3);
  scarfRibbonGeo.setAttribute('position', scarfPosAttr);
  scarfRibbonGeo.setIndex(scarfIndices);
  const scarfRibbonMesh = new THREE.Mesh(scarfRibbonGeo, princeScarfMat);
  scarfRibbonMesh.position.set(-0.12, 0.548, 0.015);
  princeTorso.add(scarfRibbonMesh);

  // Delicate golden fringe tassels attached to a tip anchor synced to scarf end
  const scarfTipGroup = new THREE.Group();
  scarfRibbonMesh.add(scarfTipGroup);
  const fringeGeo = trackGeo(new THREE.ConeGeometry(0.010, 0.068, 6));
  fringeGeo.rotateZ(Math.PI / 2);
  for (let f = -3; f <= 3; f++) {
    const fringe = new THREE.Mesh(fringeGeo, princeGoldMat);
    fringe.position.set(-0.032, f * 0.010, 0);
    scarfTipGroup.add(fringe);
  }

  const updateScarfRibbon = (elapsed: number) => {
    const totalLen = 0.88;
    let tipX = 0;
    let tipY = 0;
    let tipZ = 0;
    let tipYaw = 0;
    for (let iu = 0; iu < scarfCols; iu++) {
      const u = iu / SCARF_SEGS_U; // 0 = neck anchor -> 1 = windblown tip
      const amp = 0.02 + Math.pow(u, 1.35) * 0.145;
      const phase = elapsed * 3.1 - u * 4.4;
      const cx = -u * totalLen;
      const cy = Math.sin(phase) * amp + u * 0.06 - Math.pow(u, 2.0) * 0.04;
      const cz = Math.cos(phase * 0.78) * amp * 1.15 - u * 0.05;
      const halfH = THREE.MathUtils.lerp(0.052, 0.034, u);
      const twist = Math.sin(phase * 0.62) * (0.28 + u * 0.42);
      const cosT = Math.cos(twist);
      const sinT = Math.sin(twist);

      if (iu === SCARF_SEGS_U) {
        tipX = cx;
        tipY = cy;
        tipZ = cz;
        tipYaw = Math.sin(phase * 0.78) * 0.35;
      }

      for (let iv = 0; iv < scarfRows; iv++) {
        const v = (iv / SCARF_SEGS_V) * 2 - 1; // -1..1 across ribbon height
        const foldOffset = Math.sin(v * Math.PI * 1.5 + phase) * 0.010 * (0.3 + u * 0.7);
        const ly = v * halfH;
        const idx = iu * scarfRows + iv;
        scarfPositions[idx * 3] = cx;
        scarfPositions[idx * 3 + 1] = cy + ly * cosT;
        scarfPositions[idx * 3 + 2] = cz + ly * sinT + foldOffset;
      }
    }
    scarfPosAttr.needsUpdate = true;
    scarfRibbonGeo.computeVertexNormals();
    scarfTipGroup.position.set(tipX, tipY, tipZ);
    scarfTipGroup.rotation.set(0, tipYaw, Math.sin(elapsed * 3.1 - 4.4) * 0.25);
  };
  updateScarfRibbon(0);

  // 4. A Rosa inside her Blown-Crystal Cloche (standing on the upper-right crest of B-612)
  const roseGroup = new THREE.Group();
  const roseDir = new THREE.Vector3(0.45, 0.87, 0.18).normalize();
  roseGroup.position.copy(sampleSurfacePos(roseDir, -0.025));
  roseGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), roseDir);
  closeUpDetailGroup.add(roseGroup);

  // Dedicated Rose Materials
  const woodPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x451a03,
      emissive: 0x1c0a01,
      emissiveIntensity: 0.25,
      roughness: 0.50,
      fog: false,
    })
  );
  const clocheBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.38,
      roughness: 0.20,
      metalness: 0.92,
      fog: false,
    })
  );
  const velvetPadMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x881337, // deep burgundy velvet cushion
      emissive: 0x4c0519,
      emissiveIntensity: 0.34,
      roughness: 0.90,
      sheen: 0.85,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xfda4af),
      fog: false,
    })
  );
  const roseStemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15803d,
      emissive: 0x14532d,
      emissiveIntensity: 0.35,
      roughness: 0.56,
      fog: false,
    })
  );
  const roseLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0x14532d,
      emissiveIntensity: 0.34,
      roughness: 0.44,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  const roseThornMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbe123c,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      roughness: 0.48,
      fog: false,
    })
  );
  const rosePetalVelvetMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      emissive: 0x9f1239,
      emissiveIntensity: 0.32,
      roughness: 0.36,
      sheen: 0.95,
      sheenRoughness: 0.34,
      sheenColor: new THREE.Color(0xffe4e6),
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  const roseHeartMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.32,
      fog: false,
    })
  );
  const dewDropMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.45,
      roughness: 0.04,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      fog: false,
    })
  );

  // Turned Antique Walnut & Brass Cloche Pedestal + 4 Brass Bun Feet
  const pedestalLatheGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.018),
        new THREE.Vector2(0.45, 0.018),
        new THREE.Vector2(0.45, 0.042),
        new THREE.Vector2(0.41, 0.068),
        new THREE.Vector2(0.39, 0.084),
        new THREE.Vector2(0.35, 0.105),
        new THREE.Vector2(0.0, 0.105),
      ],
      28
    )
  );
  const woodPlinth = new THREE.Mesh(pedestalLatheGeo, woodPlinthMat);
  roseGroup.add(woodPlinth);

  const footGeo = trackGeo(new THREE.SphereGeometry(0.030, 10, 8));
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2 + Math.PI / 4;
    const foot = new THREE.Mesh(footGeo, clocheBrassMat);
    foot.position.set(Math.cos(a) * 0.39, 0.016, Math.sin(a) * 0.39);
    foot.scale.set(1.15, 0.72, 1.15);
    roseGroup.add(foot);
  }

  const brassGalleryGeo = trackGeo(new THREE.TorusGeometry(0.365, 0.018, 8, 28));
  brassGalleryGeo.rotateX(Math.PI / 2);
  const clocheBase = new THREE.Mesh(brassGalleryGeo, clocheBrassMat);
  clocheBase.position.y = 0.108;
  roseGroup.add(clocheBase);

  const starStudGeo = trackGeo(new THREE.OctahedronGeometry(0.015, 0));
  for (let s = 0; s < 8; s++) {
    const a = (s * Math.PI * 2) / 8;
    const stud = new THREE.Mesh(starStudGeo, princeGoldMat);
    stud.position.set(Math.cos(a) * 0.382, 0.108, Math.sin(a) * 0.382);
    roseGroup.add(stud);
  }

  // Tufted burgundy velvet cushion with braided gold cord edge
  const velvetPadGeo = trackGeo(new THREE.SphereGeometry(0.31, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42));
  const velvetPad = new THREE.Mesh(velvetPadGeo, velvetPadMat);
  velvetPad.position.y = 0.085;
  velvetPad.scale.set(1.0, 0.24, 1.0);
  roseGroup.add(velvetPad);

  const cushionCordGeo = trackGeo(new THREE.TorusGeometry(0.305, 0.009, 6, 28));
  cushionCordGeo.rotateX(Math.PI / 2);
  const cushionCord = new THREE.Mesh(cushionCordGeo, clocheBrassMat);
  cushionCord.position.y = 0.122;
  roseGroup.add(cushionCord);

  // 3 Fallen curved velvety rose petals resting gently on the cushion
  const fallenPetalGeo = trackGeo(
    createCurvedRosePetalGeo(0.088, 0.102, 0.016, 0.012, 8, 8, 0x9f1239, 0xfb7185, 0.006, 0.4)
  );
  const fallenSpecs = [
    { x: 0.145, z: 0.085, ry: 0.65, rz: 0.12 },
    { x: -0.125, z: 0.12, ry: 2.2, rz: -0.10 },
    { x: 0.015, z: -0.155, ry: -1.45, rz: 0.08 },
  ];
  for (const fp of fallenSpecs) {
    const fallen = new THREE.Mesh(fallenPetalGeo, rosePetalVelvetMat);
    fallen.position.set(fp.x, 0.142, fp.z);
    fallen.rotation.set(Math.PI * 0.44, fp.ry, fp.rz);
    roseGroup.add(fallen);
  }

  // Internal romantic rose-gold glow light inside the cloche
  const roseGlowLight = new THREE.PointLight(0xff6688, 1.35, 3.6, 1.7);
  roseGlowLight.position.set(0, 0.56, 0);
  roseGroup.add(roseGlowLight);

  // Graceful Tapered S-Curved Botanical Stem with 4 hooked thorns & compound 3-leaflet sprigs
  const roseStemPivot = new THREE.Group();
  roseStemPivot.position.y = 0.142;
  roseGroup.add(roseStemPivot);

  const stemPoints = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.032, 0.14, 0.016),
    new THREE.Vector3(0.024, 0.28, -0.014),
    new THREE.Vector3(-0.016, 0.42, 0.018),
    new THREE.Vector3(0, 0.545, 0.006),
  ];
  const stemCurve = new THREE.CatmullRomCurve3(stemPoints);
  const roseStemGeo = trackGeo(createTaperedTubeGeo(stemPoints, 0.025, 0.015, 24, 9));
  const roseStem = new THREE.Mesh(roseStemGeo, roseStemMat);
  roseStemPivot.add(roseStem);

  // 4 Signature Hooked Rose Thorns ("tenho meus quatro espinhos!")
  const thornGeo = trackGeo(createHookedThornGeo());
  const thornSpecs: Array<[number, number, number]> = [
    [0.11, -1, 0.3],
    [0.21, 1, 2.2],
    [0.32, -1, -1.1],
    [0.44, 1, 0.8],
  ];
  for (const [ty, dirX, yawA] of thornSpecs) {
    const stemPt = stemCurve.getPointAt(THREE.MathUtils.clamp(ty / 0.545, 0, 1));
    const thorn = new THREE.Mesh(thornGeo, roseThornMat);
    thorn.position.set(
      stemPt.x + Math.cos(yawA) * 0.020,
      stemPt.y,
      stemPt.z + Math.sin(yawA) * 0.020
    );
    thorn.rotation.y = -yawA + (dirX > 0 ? 0 : Math.PI);
    thorn.rotation.z = -1.18;
    roseStemPivot.add(thorn);
  }

  // Compound 3-Leaflet Rose Sprigs (curved petiole + 1 terminal leaflet + 2 lateral leaflets)
  const termLeafGeo = trackGeo(createBotanicalRoseLeafGeo(0.165, 0.098, 8, 12));
  const sideLeafGeo = trackGeo(createBotanicalRoseLeafGeo(0.118, 0.072, 7, 10));
  const sprigPetioleCurve = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.045, 0.016, 0),
    new THREE.Vector3(0.095, 0.012, 0),
  ];
  const sprigPetioleGeo = trackGeo(createTaperedTubeGeo(sprigPetioleCurve, 0.008, 0.0045, 8, 6));

  const leafSprigSpecs: Array<{ t: number; side: number; yaw: number; pitch: number; scale: number }> = [
    { t: 0.28, side: -1, yaw: 0.22, pitch: 0.34, scale: 1.04 },
    { t: 0.48, side: 1, yaw: -0.30, pitch: 0.30, scale: 1.08 },
    { t: 0.69, side: -1, yaw: 0.62, pitch: 0.40, scale: 0.92 },
  ];
  for (const ls of leafSprigSpecs) {
    const stemPt = stemCurve.getPointAt(ls.t);
    const sprigPivot = new THREE.Group();
    sprigPivot.position.copy(stemPt);
    sprigPivot.rotation.y = (ls.side < 0 ? Math.PI : 0) + ls.yaw;
    sprigPivot.rotation.z = ls.pitch;
    sprigPivot.scale.setScalar(ls.scale);
    roseStemPivot.add(sprigPivot);

    const petiole = new THREE.Mesh(sprigPetioleGeo, roseStemMat);
    sprigPivot.add(petiole);

    // Terminal leaflet at petiole tip
    const termBlade = new THREE.Mesh(termLeafGeo, roseLeafMat);
    termBlade.position.set(0.092, 0.012, 0);
    termBlade.rotation.z = -0.10;
    sprigPivot.add(termBlade);

    // Opposite lateral pair of serrated rose leaflets
    for (const lat of [-1, 1]) {
      const latLeaf = new THREE.Mesh(sideLeafGeo, roseLeafMat);
      latLeaf.position.set(0.052, 0.015, lat * 0.008);
      latLeaf.rotation.y = lat * -1.02;
      latLeaf.rotation.z = 0.06;
      sprigPivot.add(latLeaf);
    }
  }

  // Multi-tiered Botanical Rose Blossom (Urn Receptacle, Recurved Calyx & 24 Spiral Phyllotaxis Petals)
  const roseBudGroup = new THREE.Group();
  roseBudGroup.position.set(0, 0.548, 0.006);
  roseStemPivot.add(roseBudGroup);

  // Urn-shaped floral hip/receptacle cleanly bridging stem into calyx
  const receptacleGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.016, -0.028),
        new THREE.Vector2(0.026, -0.010),
        new THREE.Vector2(0.054, 0.014),
        new THREE.Vector2(0.058, 0.030),
        new THREE.Vector2(0.044, 0.040),
        new THREE.Vector2(0.0, 0.040),
      ],
      16
    )
  );
  const receptacle = new THREE.Mesh(receptacleGeo, roseStemMat);
  roseBudGroup.add(receptacle);

  // 5 Slender Recurved Botanical Calyx Sepals hugging the floral hip
  const sepalGeo = trackGeo(createCalyxSepalGeo(0.165, 0.048, 6, 10));
  for (let sp = 0; sp < 5; sp++) {
    const a = (sp * Math.PI * 2) / 5 + 0.18;
    const sepalPivot = new THREE.Group();
    sepalPivot.position.y = 0.022;
    sepalPivot.rotation.y = a;
    roseBudGroup.add(sepalPivot);

    const sepal = new THREE.Mesh(sepalGeo, roseLeafMat);
    sepal.position.set(0.036, 0, 0);
    sepal.rotation.z = -0.18;
    sepalPivot.add(sepal);
  }

  // Deep hidden warm heart glow inside the tightly furled spiral core
  const roseHeartGeo = trackGeo(new THREE.SphereGeometry(0.018, 8, 8));
  const roseHeart = new THREE.Mesh(roseHeartGeo, roseHeartMat);
  roseHeart.position.y = 0.088;
  roseBudGroup.add(roseHeart);

  // Golden-angle Spiral Phyllotaxis Rose Petals (~23 sculpted vertex-colored velvet petals across 4 tiers!)
  // Core Spiral Cone (4 tightly furled inner petals)
  const corePetalGeo = trackGeo(
    createCurvedRosePetalGeo(0.095, 0.135, 0.042, 0.006, 10, 10, 0x701a3c, 0xe11d48, 0.004, 0.1)
  );
  for (let c = 0; c < 4; c++) {
    const a = c * 2.39996; // Golden angle ~137.5 deg
    const pPivot = new THREE.Group();
    pPivot.position.y = 0.042 + c * 0.003;
    pPivot.rotation.y = a;
    roseBudGroup.add(pPivot);

    const petal = new THREE.Mesh(corePetalGeo, rosePetalVelvetMat);
    petal.position.set(0.004, 0, 0.012 + c * 0.002);
    petal.rotation.x = 0.08 + c * 0.02;
    petal.rotation.y = 0.34;
    pPivot.add(petal);
  }

  // Tier 2: Inner cupped velvet whorl (5 petals)
  const tier2PetalGeo = trackGeo(
    createCurvedRosePetalGeo(0.138, 0.165, 0.048, 0.020, 12, 12, 0x881337, 0xf43f5e, 0.008, 1.1)
  );
  for (let p = 0; p < 5; p++) {
    const a = (p * Math.PI * 2) / 5 + 0.42;
    const pPivot = new THREE.Group();
    pPivot.position.y = 0.036;
    pPivot.rotation.y = a;
    roseBudGroup.add(pPivot);

    const petal = new THREE.Mesh(tier2PetalGeo, rosePetalVelvetMat);
    petal.position.set(0, 0, 0.030);
    petal.rotation.x = 0.28 + (p % 2) * 0.04;
    petal.rotation.y = 0.16;
    pPivot.add(petal);
  }

  // Tier 3: Mid luminous rose whorl (6 ruffled petals)
  const tier3PetalGeo = trackGeo(
    createCurvedRosePetalGeo(0.178, 0.185, 0.046, 0.045, 12, 12, 0x9f1239, 0xfb7185, 0.012, 2.3)
  );
  for (let p = 0; p < 6; p++) {
    const a = (p * Math.PI * 2) / 6 + 0.15;
    const pPivot = new THREE.Group();
    pPivot.position.y = 0.028;
    pPivot.rotation.y = a;
    roseBudGroup.add(pPivot);

    const petal = new THREE.Mesh(tier3PetalGeo, rosePetalVelvetMat);
    petal.position.set(0, 0, 0.050);
    petal.rotation.x = 0.54 + (p % 2) * 0.05;
    pPivot.add(petal);
  }

  // Tier 4: Outer lush coral-blush whorl (8 unfurling petals + sparkling morning dew drops)
  const tier4PetalGeo = trackGeo(
    createCurvedRosePetalGeo(0.205, 0.195, 0.040, 0.072, 12, 12, 0xbe123c, 0xfecdd3, 0.015, 0.7)
  );
  const dewGeo = trackGeo(new THREE.SphereGeometry(0.0105, 8, 8));
  for (let p = 0; p < 8; p++) {
    const a = (p * Math.PI * 2) / 8 + 0.32;
    const pPivot = new THREE.Group();
    pPivot.position.y = 0.022;
    pPivot.rotation.y = a;
    roseBudGroup.add(pPivot);

    const petal = new THREE.Mesh(tier4PetalGeo, rosePetalVelvetMat);
    petal.position.set(0, 0, 0.068);
    petal.rotation.x = 0.84 + (p % 2) * 0.06;
    pPivot.add(petal);

    if (p === 0 || p === 3 || p === 6) {
      const dew = new THREE.Mesh(dewGeo, dewDropMat);
      dew.position.set(0.024, 0.132, 0.074);
      dew.scale.set(1.0, 0.72, 1.0);
      pPivot.add(dew);
    }
  }

  // 4 Gentle Floating Golden Pollen Motes inside the glass cloche
  const pollenGeo = trackGeo(new THREE.SphereGeometry(0.013, 6, 6));
  const pollenMotes: Array<{ mesh: THREE.Mesh; radius: number; baseY: number; speed: number; phase: number }> = [];
  for (let m = 0; m < 4; m++) {
    const mote = new THREE.Mesh(pollenGeo, roseHeartMat);
    roseGroup.add(mote);
    pollenMotes.push({
      mesh: mote,
      radius: 0.15 + (m % 2) * 0.08,
      baseY: 0.44 + m * 0.14,
      speed: 0.95 + m * 0.35,
      phase: (m * Math.PI) / 2,
    });
  }

  // Optical Fresnel Blown-Crystal Bell Cloche (crystal-clear center, glowing icy-silver glass rim from every angle)
  const clocheFresnelMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uRimColor: { value: new THREE.Color(0xdbeafe) },
        uSpecColor: { value: new THREE.Color(0xffffff) },
      },
      vertexShader: `
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uRimColor;
        uniform vec3 uSpecColor;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        void main() {
          vec3 N = normalize(vViewNormal);
          vec3 V = normalize(vViewDir);
          float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.5);
          vec3 lightDir1 = normalize(vec3(-0.55, 0.65, 0.55));
          vec3 lightDir2 = normalize(vec3(0.65, 0.35, 0.45));
          vec3 halfVec1 = normalize(lightDir1 + V);
          vec3 halfVec2 = normalize(lightDir2 + V);
          float spec1 = pow(max(dot(N, halfVec1), 0.0), 48.0);
          float spec2 = pow(max(dot(N, halfVec2), 0.0), 28.0);
          vec3 col = mix(uRimColor, uSpecColor, clamp(spec1 + spec2 * 0.65 + fresnel * 0.35, 0.0, 1.0));
          float alpha = clamp(0.03 + fresnel * 0.54 + spec1 * 0.65 + spec2 * 0.25, 0.0, 0.85);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      fog: false,
    })
  );

  const clocheCollarGeo = trackGeo(new THREE.TorusGeometry(0.328, 0.013, 8, 28));
  clocheCollarGeo.rotateX(Math.PI / 2);
  const clocheCollar = new THREE.Mesh(clocheCollarGeo, clocheBrassMat);
  clocheCollar.position.y = 0.125;
  roseGroup.add(clocheCollar);

  const clocheProfilePts: THREE.Vector2[] = [
    new THREE.Vector2(0.332, 0.125),
    new THREE.Vector2(0.324, 0.17),
    new THREE.Vector2(0.318, 0.56),
    new THREE.Vector2(0.316, 0.85),
    new THREE.Vector2(0.285, 0.98),
    new THREE.Vector2(0.215, 1.08),
    new THREE.Vector2(0.115, 1.145),
    new THREE.Vector2(0.045, 1.165),
  ];
  const clocheLatheGeo = trackGeo(new THREE.LatheGeometry(clocheProfilePts, 32));
  const clocheGlassMesh = new THREE.Mesh(clocheLatheGeo, clocheFresnelMat);
  clocheGlassMesh.renderOrder = 15;
  roseGroup.add(clocheGlassMesh);

  const clocheRingGeo = trackGeo(new THREE.TorusGeometry(0.048, 0.012, 8, 16));
  clocheRingGeo.rotateX(Math.PI / 2);
  const clocheCrownRing = new THREE.Mesh(clocheRingGeo, clocheBrassMat);
  clocheCrownRing.position.y = 1.172;
  roseGroup.add(clocheCrownRing);

  const clocheKnobGeo = trackGeo(new THREE.SphereGeometry(0.040, 12, 10));
  const clocheKnob = new THREE.Mesh(clocheKnobGeo, clocheBrassMat);
  clocheKnob.position.y = 1.212;
  roseGroup.add(clocheKnob);

  // Ornate star finial crown on top of the cloche
  const clocheStarFinialGeo = trackGeo(new THREE.OctahedronGeometry(0.032, 0));
  const clocheStarFinial = new THREE.Mesh(clocheStarFinialGeo, princeGoldMat);
  clocheStarFinial.position.y = 1.268;
  clocheStarFinial.scale.set(0.85, 1.35, 0.85);
  roseGroup.add(clocheStarFinial);

  // 4B. Miniature Folding Rose Wind-Screen ("Biombo da Rosa") beside her cloche
  const screenDir = new THREE.Vector3(0.71, 0.69, 0.09).normalize();
  const screenGroup = new THREE.Group();
  screenGroup.position.copy(sampleSurfacePos(screenDir, -0.01));
  screenGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), screenDir);
  screenGroup.rotateY(-0.55);
  closeUpDetailGroup.add(screenGroup);

  const screenPanelMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe4e6,
      emissive: 0x9f1239,
      emissiveIntensity: 0.24,
      roughness: 0.55,
      sheen: 0.7,
      sheenColor: new THREE.Color(0xfecdd3),
      fog: false,
    })
  );
  const screenFrameGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.36, 0.018));
  const screenInlayGeo = trackGeo(new THREE.BoxGeometry(0.112, 0.30, 0.022));
  const screenConfigs: Array<{ x: number; z: number; ry: number }> = [
    { x: -0.135, z: 0.032, ry: 0.42 },
    { x: 0, z: 0, ry: 0 },
    { x: 0.135, z: 0.032, ry: -0.42 },
  ];
  for (const sc of screenConfigs) {
    const pHolder = new THREE.Group();
    pHolder.position.set(sc.x, 0.18, sc.z);
    pHolder.rotation.y = sc.ry;
    pHolder.add(new THREE.Mesh(screenFrameGeo, clocheBrassMat));
    pHolder.add(new THREE.Mesh(screenInlayGeo, screenPanelMat));
    screenGroup.add(pHolder);
  }

  // 5. Golden Stardust Ring, Textured Sparkling Stars, Cratered Moonlet & Deep Nebula Halo
  // Crisp 4-point star & radial sparkle texture (prevents square untextured point dots)
  const starCanvas = document.createElement('canvas');
  starCanvas.width = 64;
  starCanvas.height = 64;
  const stCtx = starCanvas.getContext('2d');
  if (stCtx) {
    const stGrad = stCtx.createRadialGradient(32, 32, 1, 32, 32, 28);
    stGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    stGrad.addColorStop(0.22, 'rgba(254, 240, 138, 0.92)');
    stGrad.addColorStop(0.55, 'rgba(254, 215, 170, 0.32)');
    stGrad.addColorStop(1, 'rgba(254, 215, 170, 0)');
    stCtx.fillStyle = stGrad;
    stCtx.fillRect(0, 0, 64, 64);

    // Delicate 4-pointed star flare rays
    stCtx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    stCtx.beginPath();
    stCtx.ellipse(32, 32, 24, 2.2, 0, 0, Math.PI * 2);
    stCtx.fill();
    stCtx.beginPath();
    stCtx.ellipse(32, 32, 2.2, 24, 0, 0, Math.PI * 2);
    stCtx.fill();
  }
  const starSparkleTex = new THREE.CanvasTexture(starCanvas);
  starSparkleTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(starSparkleTex);

  // Disabled bright starlight flare so the planetoid reads naturally in the sky without glaring
  const skyGlowSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: starSparkleTex,
      color: 0xffeaae,
      transparent: true,
      opacity: 0,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const skyGlowSprite = new THREE.Sprite(skyGlowSpriteMat);
  skyGlowSprite.scale.set(1, 1, 1);
  skyGlowSprite.renderOrder = 10;
  skyGlowSprite.visible = false;
  planetFloatGroup.add(skyGlowSprite);

  let isSimplified = true;
  closeUpDetailGroup.visible = false;

  // Delicate tilted planetary stardust ring sweeping gracefully around B-612
  const ringGeo = trackGeo(new THREE.RingGeometry(2.92, 4.45, isLow ? 48 : 80));
  const ringMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uInnerCol: { value: new THREE.Color(0xe5cfa0) },
        uOuterCol: { value: new THREE.Color(0x94a3b8) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uInnerCol;
        uniform vec3 uOuterCol;
        varying vec3 vPos;
        void main() {
          float r = length(vPos.xy);
          float normR = clamp((r - 2.92) / (4.45 - 2.92), 0.0, 1.0);
          float edgeFade = smoothstep(0.0, 0.22, normR) * (1.0 - smoothstep(0.72, 1.0, normR));
          float bands = 0.55 + 0.45 * sin(normR * 26.0 - uTime * 0.45) * cos(normR * 11.0 + 0.6);
          float angle = atan(vPos.y, vPos.x);
          float arcShimmer = 0.78 + 0.22 * sin(angle * 3.0 + uTime * 0.6 + normR * 5.0);
          vec3 col = mix(uInnerCol, uOuterCol, normR);
          float alpha = edgeFade * bands * arcShimmer * 0.14;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  const stardustRing = new THREE.Mesh(ringGeo, ringMat);
  stardustRing.rotation.set(Math.PI * 0.42, 0.14, -0.22);
  stardustRing.renderOrder = 8;
  planetFloatGroup.add(stardustRing);

  // Orbiting subtle starlight specks around the planetary ring
  const orbitStarCount = isLow ? 22 : 42;
  const orbitPositions = new Float32Array(orbitStarCount * 3);
  const orbitColors = new Float32Array(orbitStarCount * 3);
  const starPalette = [
    new THREE.Color(0xfef08a),
    new THREE.Color(0xe2e8f0),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfecdd3),
  ];
  for (let i = 0; i < orbitStarCount; i++) {
    const a = (i / orbitStarCount) * Math.PI * 2;
    const r = 3.05 + (i % 4) * 0.44;
    orbitPositions[i * 3] = Math.cos(a) * r;
    orbitPositions[i * 3 + 1] = Math.sin(a * 2.0 + i * 0.4) * 0.92 + 0.48;
    orbitPositions[i * 3 + 2] = Math.sin(a) * r;
    const sc = starPalette[i % starPalette.length];
    orbitColors[i * 3] = sc.r;
    orbitColors[i * 3 + 1] = sc.g;
    orbitColors[i * 3 + 2] = sc.b;
  }
  const orbitGeo = trackGeo(new THREE.BufferGeometry());
  orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPositions, 3));
  orbitGeo.setAttribute('color', new THREE.BufferAttribute(orbitColors, 3));
  const orbitMat = trackMat(
    new THREE.PointsMaterial({
      map: starSparkleTex,
      vertexColors: true,
      size: 0.24,
      transparent: true,
      opacity: 0.42,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const orbitPoints = new THREE.Points(orbitGeo, orbitMat);
  orbitPoints.renderOrder = 9;
  planetFloatGroup.add(orbitPoints);

  // Orbiting sculpted cratered mini-moonlet
  const moonOrbitPivot = new THREE.Group();
  moonOrbitPivot.rotation.z = 0.24;
  planetFloatGroup.add(moonOrbitPivot);

  const moonletGeo = trackGeo(new THREE.IcosahedronGeometry(0.145, 2));
  const mPos = moonletGeo.attributes.position as THREE.BufferAttribute;
  const mCols = new Float32Array(mPos.count * 3);
  const mCream = new THREE.Color(0xfef9c3);
  const mAmber = new THREE.Color(0xfde047);
  const mShade = new THREE.Color(0xd97706);
  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const my = mPos.getY(i);
    const mz = mPos.getZ(i);
    const mLen = Math.hypot(mx, my, mz) || 1;
    const nx = mx / mLen;
    const ny = my / mLen;
    const nz = mz / mLen;
    const dip = Math.sin(nx * 6.0 + ny * 5.0) * Math.cos(nz * 6.0) * 0.015;
    const mr = 0.145 + dip;
    mPos.setXYZ(i, nx * mr, ny * mr, nz * mr);
    tmpCol.copy(mAmber).lerp(dip > 0 ? mCream : mShade, Math.min(1, Math.abs(dip) * 42));
    mCols[i * 3] = tmpCol.r;
    mCols[i * 3 + 1] = tmpCol.g;
    mCols[i * 3 + 2] = tmpCol.b;
  }
  moonletGeo.setAttribute('color', new THREE.BufferAttribute(mCols, 3));
  moonletGeo.computeVertexNormals();

  const moonletMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0x451a03,
      emissiveIntensity: 0.14,
      roughness: 0.72,
      fog: false,
    })
  );
  const moonlet = new THREE.Mesh(moonletGeo, moonletMat);
  moonlet.position.set(3.65, 0.32, 0);
  moonOrbitPivot.add(moonlet);

  const moonGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: smokeTex,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.14,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const moonGlow = new THREE.Sprite(moonGlowMat);
  moonGlow.position.copy(moonlet.position);
  moonGlow.scale.setScalar(0.42);
  moonGlow.visible = false;
  moonOrbitPivot.add(moonGlow);

  const moonTrailCount = 10;
  const moonTrailPos = new Float32Array(moonTrailCount * 3);
  for (let i = 0; i < moonTrailCount; i++) {
    const a = -i * 0.095;
    moonTrailPos[i * 3] = Math.cos(a) * 3.65;
    moonTrailPos[i * 3 + 1] = 0.32 - i * 0.012;
    moonTrailPos[i * 3 + 2] = Math.sin(a) * 3.65;
  }
  const moonTrailGeo = trackGeo(new THREE.BufferGeometry());
  moonTrailGeo.setAttribute('position', new THREE.BufferAttribute(moonTrailPos, 3));
  const moonTrailMat = trackMat(
    new THREE.PointsMaterial({
      map: starSparkleTex,
      color: 0xfef9c3,
      size: 0.16,
      transparent: true,
      opacity: 0.25,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const moonTrailPoints = new THREE.Points(moonTrailGeo, moonTrailMat);
  moonTrailPoints.renderOrder = 9;
  moonOrbitPivot.add(moonTrailPoints);

  // Soft Twilight Deep-Space Nebula Glow & Occasional Shooting Star behind B-612 (close-up only)
  const nebulaCanvas = document.createElement('canvas');
  nebulaCanvas.width = 256;
  nebulaCanvas.height = 256;
  const nbCtx = nebulaCanvas.getContext('2d');
  if (nbCtx) {
    const nbGrad = nbCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    nbGrad.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
    nbGrad.addColorStop(0.32, 'rgba(167, 139, 250, 0.14)');
    nbGrad.addColorStop(0.64, 'rgba(56, 189, 248, 0.06)');
    nbGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    nbCtx.fillStyle = nbGrad;
    nbCtx.fillRect(0, 0, 256, 256);
  }
  const nebulaTex = new THREE.CanvasTexture(nebulaCanvas);
  nebulaTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(nebulaTex);

  const nebulaMat = trackMat(
    new THREE.SpriteMaterial({
      map: nebulaTex,
      transparent: true,
      opacity: 0.42,
      blending: THREE.NormalBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const nebulaBackdrop = new THREE.Sprite(nebulaMat);
  nebulaBackdrop.position.set(0.35, 0.45, -5.6);
  nebulaBackdrop.scale.set(14.5, 11.5, 1);
  nebulaBackdrop.renderOrder = 1;
  closeUpDetailGroup.add(nebulaBackdrop);

  const shootingStarGeo = trackGeo(new THREE.PlaneGeometry(1.85, 0.09));
  const shootingStarMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uAlpha: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float head = smoothstep(0.0, 0.92, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
          float core = exp(-pow((vUv.y - 0.5) * 4.5, 2.0));
          vec3 col = mix(vec3(0.55, 0.82, 1.0), vec3(1.0, 0.96, 0.78), vUv.x);
          gl_FragColor = vec4(col, head * core * uAlpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  const shootingStarMesh = new THREE.Mesh(shootingStarGeo, shootingStarMat);
  shootingStarMesh.position.set(0, 4.2, -4.4);
  shootingStarMesh.rotation.z = -0.34;
  shootingStarMesh.renderOrder = 2;
  shootingStarMesh.visible = false;
  closeUpDetailGroup.add(shootingStarMesh);

  const setSimplifiedMode = (simplified: boolean) => {
    isSimplified = simplified;
    closeUpDetailGroup.visible = !simplified;
    planetHalo.visible = !simplified;
    moonGlow.visible = !simplified;
    skyGlowSprite.visible = false;
  };

  // 6. Twin Cosmic Comic Speech Bubbles (high-res 1024x512 parchment cards, clean bold ink)
  const princeCanvas = document.createElement('canvas');
  princeCanvas.width = 1024;
  princeCanvas.height = 512;
  const princeTex = new THREE.CanvasTexture(princeCanvas);
  princeTex.colorSpace = THREE.SRGBColorSpace;
  princeTex.anisotropy = 4;
  textures.push(princeTex);

  const princeBubbleMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: princeTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
  );
  const bubbleGeo = trackGeo(new THREE.PlaneGeometry(6.15, 3.075));
  const princeBubbleMesh = new THREE.Mesh(bubbleGeo, princeBubbleMat);
  princeBubbleMesh.position.set(-3.12, 5.15, 0.28);
  princeBubbleMesh.renderOrder = 40;
  princeBubbleMesh.visible = false;
  closeUpDetailGroup.add(princeBubbleMesh);

  const roseCanvas = document.createElement('canvas');
  roseCanvas.width = 1024;
  roseCanvas.height = 512;
  const roseTex = new THREE.CanvasTexture(roseCanvas);
  roseTex.colorSpace = THREE.SRGBColorSpace;
  roseTex.anisotropy = 4;
  textures.push(roseTex);

  const roseBubbleMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: roseTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false,
      fog: false,
    })
  );
  const roseBubbleMesh = new THREE.Mesh(bubbleGeo, roseBubbleMat);
  roseBubbleMesh.position.set(3.12, 5.15, 0.28);
  roseBubbleMesh.renderOrder = 41;
  roseBubbleMesh.visible = false;
  closeUpDetailGroup.add(roseBubbleMesh);

  let dialogueDeck: number[] = [];
  let deckCursor = 0;
  let lastShownIdx = -1;

  const shuffleDeck = () => {
    dialogueDeck = Array.from({ length: LITTLE_PRINCE_DIALOGUES.length }, (_, i) => i);
    for (let i = dialogueDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = dialogueDeck[i];
      dialogueDeck[i] = dialogueDeck[j];
      dialogueDeck[j] = tmp;
    }
    if (dialogueDeck.length > 1 && dialogueDeck[0] === lastShownIdx) {
      const swapIdx = 1 + Math.floor(Math.random() * (dialogueDeck.length - 1));
      const tmp = dialogueDeck[0];
      dialogueDeck[0] = dialogueDeck[swapIdx];
      dialogueDeck[swapIdx] = tmp;
    }
    deckCursor = 0;
  };

  const nextRandomPairIndex = (): number => {
    if (deckCursor >= dialogueDeck.length) {
      shuffleDeck();
    }
    const picked = dialogueDeck[deckCursor++];
    lastShownIdx = picked;
    return picked;
  };

  shuffleDeck();
  let dialoguePairIdx = nextRandomPairIndex();
  let pairElapsed = 0;
  const PAIR_DURATION = 12.0;
  let renderedPairIdx = -1;

  const syncPairTextures = (idx: number) => {
    const pair = LITTLE_PRINCE_DIALOGUES[idx % LITTLE_PRINCE_DIALOGUES.length];
    drawCosmicSpeechBubble(
      princeCanvas,
      pair.prince,
      '#d97706',
      '#fffef6',
      '#fef3c7',
      'right'
    );
    princeTex.needsUpdate = true;

    drawCosmicSpeechBubble(
      roseCanvas,
      pair.rose,
      '#e11d48',
      '#fffafb',
      '#ffe4e6',
      'left'
    );
    roseTex.needsUpdate = true;
    renderedPairIdx = idx;
  };
  syncPairTextures(dialoguePairIdx);

  return {
    group,
    resetDialogue: () => {
      pairElapsed = 0.25;
      dialoguePairIdx = nextRandomPairIndex();
      if (renderedPairIdx !== dialoguePairIdx) {
        syncPairTextures(dialoguePairIdx);
      }
    },
    setSimplifiedMode,
    update: (dt: number, elapsed: number, telescopeActive: boolean) => {
      // Gentle asteroid levitation, orbiting moonlet, stardust ring & twinkling stars
      planetFloatGroup.position.y = Math.sin(elapsed * 0.65) * 0.14;
      orbitPoints.rotation.y = elapsed * 0.22;
      orbitPoints.rotation.z = Math.sin(elapsed * 0.3) * 0.14;
      orbitMat.opacity = 0.34 + Math.sin(elapsed * 2.1) * 0.06;
      moonOrbitPivot.rotation.y = elapsed * 0.38 + 1.2;
      moonlet.rotation.y = elapsed * 0.6;
      moonGlowMat.opacity = 0.12 + Math.sin(elapsed * 2.6) * 0.03;
      ringMat.uniforms.uTime.value = elapsed;
      planetHaloMat.uniforms.uTime.value = elapsed;
      if (planetMat.userData.shader) {
        planetMat.userData.shader.uniforms.uPlanetTime.value = elapsed;
      }

      // Simplified Sky View: keep bright starlight flare off so the planetoid reads naturally
      if (isSimplified) {
        skyGlowSprite.visible = false;
        return;
      }

      skyGlowSprite.visible = false;
      lanternHaloMat.opacity = 0.56 + Math.sin(elapsed * 3.8) * 0.12;
      lanternPointLight.intensity = 3.1 + Math.sin(elapsed * 3.8) * 0.45;

      // Occasional graceful shooting star streaking across deep space behind B-612
      const meteorCycle = elapsed % 8.5;
      if (meteorCycle < 1.35) {
        const mt = meteorCycle / 1.35;
        shootingStarMesh.visible = true;
        shootingStarMesh.position.set(
          THREE.MathUtils.lerp(-5.8, 5.6, mt),
          THREE.MathUtils.lerp(5.1, 1.4, mt),
          -4.4
        );
        shootingStarMat.uniforms.uAlpha.value = Math.sin(mt * Math.PI) * 0.85;
      } else {
        shootingStarMesh.visible = false;
      }

      // Active volcano soft wispy puffs rising & fading smoothly to zero
      for (let i = 0; i < smokePuffs.length; i++) {
        const sp = smokePuffs[i];
        const cycle = (elapsed * 0.36 + sp.phase) % 1;
        sp.sprite.position
          .copy(sp.basePos)
          .addScaledVector(sp.normal, cycle * 1.05);
        sp.sprite.position.x += Math.sin(elapsed * 1.6 + sp.phase * 3.0) * 0.095 * cycle;
        const sizeCurve = 0.75 + cycle * 1.65;
        sp.sprite.scale.setScalar(sp.baseScale * sizeCurve);
        const fadeIn = THREE.MathUtils.smoothstep(cycle, 0.0, 0.2);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(cycle, 0.45, 1.0);
        sp.mat.opacity = fadeIn * fadeOut * 0.52;
      }

      // Little Prince continuous golden silk scarf rippling smoothly in cosmic breeze
      updateScarfRibbon(elapsed);

      // Natural soft eye blink every ~4 seconds
      const blinkCycle = elapsed % 4.2;
      const blinkScaleY =
        blinkCycle > 4.02 ? Math.max(0.15, Math.abs(Math.cos(((blinkCycle - 4.02) / 0.18) * Math.PI))) : 1.0;
      for (let e = 0; e < princeEyePivots.length; e++) {
        princeEyePivots[e].scale.y = blinkScaleY;
      }

      // Rose gently swaying & glowing pollen motes drifting inside her crystal bell
      roseStemPivot.rotation.z = Math.sin(elapsed * 1.45) * 0.065;
      roseStemPivot.rotation.x = Math.cos(elapsed * 1.15) * 0.04;
      for (let m = 0; m < pollenMotes.length; m++) {
        const pm = pollenMotes[m];
        const a = elapsed * pm.speed + pm.phase;
        pm.mesh.position.set(
          Math.cos(a) * pm.radius,
          pm.baseY + Math.sin(elapsed * 1.4 + pm.phase) * 0.09,
          Math.sin(a) * pm.radius
        );
      }

      // Dialogue progression & speaker animation (+30% duration)
      if (telescopeActive) {
        pairElapsed += dt;
        if (pairElapsed >= PAIR_DURATION) {
          pairElapsed = 0;
          dialoguePairIdx = nextRandomPairIndex();
          syncPairTextures(dialoguePairIdx);
        }

        // Prince speaks immediately (0..11.85s); Rose answers at 2.15s (2.15..11.95s)
        const princeAlpha =
          pairElapsed < 0.42
            ? pairElapsed / 0.42
            : pairElapsed > 11.15
              ? Math.max(0, 1 - (pairElapsed - 11.15) / 0.7)
              : 1;
        const roseAlpha =
          pairElapsed < 2.15
            ? 0
            : pairElapsed < 2.60
              ? (pairElapsed - 2.15) / 0.45
              : pairElapsed > 11.25
                ? Math.max(0, 1 - (pairElapsed - 11.25) / 0.7)
                : 1;

        princeBubbleMesh.visible = princeAlpha > 0.02;
        princeBubbleMat.opacity = princeAlpha;
        roseBubbleMesh.visible = roseAlpha > 0.02;
        roseBubbleMat.opacity = roseAlpha;

        // Expressive speaker nods & articulated arm gestures while talking
        const princeTalking = pairElapsed < 4.6;
        const roseTalking = pairElapsed >= 2.2 && pairElapsed < 10.2;

        princeHead.rotation.y = princeTalking
          ? 0.24 + Math.sin(elapsed * 4.5) * 0.12
          : 0.14 + Math.sin(elapsed * 1.2) * 0.06;
        princeHead.rotation.x = princeTalking ? Math.sin(elapsed * 6.2) * 0.08 : 0;
        princeRightArmPivot.rotation.x = princeTalking
          ? -0.52 + Math.sin(elapsed * 5.0) * 0.20
          : -0.24;
        princeRightElbowPivot.rotation.x = princeTalking
          ? -0.68 + Math.cos(elapsed * 5.0) * 0.16
          : -0.42;
        princeLeftArmPivot.rotation.x = 0.14 + Math.sin(elapsed * 1.6) * 0.04;

        roseBudGroup.scale.setScalar(
          roseTalking ? 1.05 + Math.sin(elapsed * 5.2) * 0.065 : 1.0
        );
        roseGlowLight.intensity = roseTalking
          ? 1.45 + Math.sin(elapsed * 5.5) * 0.35
          : 0.9 + Math.sin(elapsed * 1.5) * 0.15;
      } else {
        princeBubbleMesh.visible = false;
        roseBubbleMesh.visible = false;
        princeHead.rotation.set(0, Math.sin(elapsed * 0.9) * 0.12, 0);
        princeRightArmPivot.rotation.x = -0.24;
        princeRightElbowPivot.rotation.x = -0.42;
        princeLeftArmPivot.rotation.x = 0.14;
        roseBudGroup.scale.setScalar(1.0);
        roseGlowLight.intensity = 0.8 + Math.sin(elapsed * 1.2) * 0.12;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
