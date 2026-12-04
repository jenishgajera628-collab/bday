import { ArrowLeft, ArrowRight, Heart, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { BirthdayWelcomePage } from "@/components/birthday/BirthdayWelcomePage";
import { Button } from "@/components/ui/button";
import {
  birthdayRevealCopy,
  centerHeartPortrait,
  heartCollagePhotos,
  isYukuHeartAnswer,
  mindSurpriseCopy,
  photo1,
  type HeartPhoto,
} from "@/lib/birthday-content";
import { CartoonVoiceController } from "@/lib/cartoon-voice";
import { StoryAudioEngine, type AudioMood } from "@/lib/story-audio";

import {
  createBicycleBoyRig,
  type BoyExpression,
  type BoyGestureHint,
  type BoyPoseMode,
} from "./story-3d/bicycle-boy";
import { createBirthdayCelebrationStage } from "./story-3d/birthday-celebration-stage";
import { createGardenWorld, groundHeightAt, pathCenterZ } from "./story-3d/garden-world";
import { createMindPortal } from "./story-3d/mind-portal";
import { createPhotoHeartSculpture } from "./story-3d/photo-heart-sculpture";
import { createParticleGlowTexture } from "./story-3d/textures";

export type StoryStage =
  | "welcome"
  | "scene1_garden"
  | "scene2_butterfly"
  | "scene3_question"
  | "scene3_yes_input"
  | "scene3_yes_reply"
  | "scene3_no_reply"
  | "heart_reveal"
  | "scene4_mind_question"
  | "scene4_mind_yes_input"
  | "scene4_mind_yes_reply"
  | "scene4_mind_no_reply"
  | "scene4_mind_portal"
  | "scene5_celebration"
  | "scene6_departure"
  | "story_end";

// Module-scope pre-allocated math scratch objects for zero-GC animation loop
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(0, 1.2, 0);
const _boyPos = new THREE.Vector3();
const _bikePos = new THREE.Vector3();
const _boyFocus = new THREE.Vector3();
const _heroFlyTarget = new THREE.Vector3();
const _heartWorldPos = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();

const _fogGardenColor = new THREE.Color(0x6e4f63);
const _bgGardenColor = new THREE.Color(0x3a2a3f);
const _fogMindColor = new THREE.Color(0x281136);
const _bgMindColor = new THREE.Color(0x1b0927);
const _fogHeartColor = new THREE.Color(0x160814);
const _bgHeartColor = new THREE.Color(0x160814);
const _fogCelebrationColor = new THREE.Color(0x230b1a);
const _bgCelebrationColor = new THREE.Color(0x180713);

const _hemiSkyGarden = new THREE.Color(0xffdae3);
const _hemiSkyWelcome = new THREE.Color(0xebd2ff);
const _hemiSkyMind = new THREE.Color(0xd5b0ff);
const _rimGardenColor = new THREE.Color(0xff9cc0);
const _rimWelcomeColor = new THREE.Color(0xf6b9e8);
const _rimMindColor = new THREE.Color(0xf272ba);

const PARKED_BIKE_X = -3.2;
const BOY_ENTER_X = -15.6;
const FLOWERS_SPOT_X = -9.8;
const RIDE_END_X = 14.5;

function createWelcomeHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.22);
  shape.bezierCurveTo(0, 0.34, -0.18, 0.42, -0.32, 0.28);
  shape.bezierCurveTo(-0.46, 0.14, -0.36, -0.12, 0, -0.34);
  shape.bezierCurveTo(0.36, -0.12, 0.46, 0.14, 0.32, 0.28);
  shape.bezierCurveTo(0.18, 0.42, 0, 0.34, 0, 0.22);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  geo.center();
  return geo;
}

function stageToAudioMood(stage: StoryStage): AudioMood {
  switch (stage) {
    case "welcome":
      return "welcome";
    case "scene1_garden":
      return "garden";
    case "scene2_butterfly":
      return "butterfly";
    case "scene3_question":
    case "scene3_yes_input":
    case "scene3_yes_reply":
    case "scene3_no_reply":
      return "heart_question";
    case "heart_reveal":
      return "heart_reveal";
    case "scene4_mind_question":
    case "scene4_mind_yes_input":
    case "scene4_mind_yes_reply":
    case "scene4_mind_no_reply":
    case "scene4_mind_portal":
      return "mind_question";
    case "scene5_celebration":
      return "celebration";
    case "scene6_departure":
    case "story_end":
      return "departure";
  }
}

export function RomanticStoryExperience() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const audioEngineRef = useRef<StoryAudioEngine | null>(null);
  const voiceRef = useRef<CartoonVoiceController | null>(null);

  const [stage, setStage] = useState<StoryStage>("welcome");
  const [questionStep, setQuestionStep] = useState<1 | 2>(1);
  const [questionButtonsVisible, setQuestionButtonsVisible] = useState(false);
  const [noSpeechStep, setNoSpeechStep] = useState<1 | 2>(1);
  const [yesAnswerInput, setYesAnswerInput] = useState("");
  const [isCorrectNameGuess, setIsCorrectNameGuess] = useState(true);

  const [mindQuestionStep, setMindQuestionStep] = useState<1 | 2>(1);
  const [mindButtonsVisible, setMindButtonsVisible] = useState(false);
  const [mindYesInput, setMindYesInput] = useState("");
  const [isMindYukuGuess, setIsMindYukuGuess] = useState(true);
  const [mindNoStep, setMindNoStep] = useState<1 | 2>(1);

  const [departureSpeechStep, setDepartureSpeechStep] = useState<1 | 2>(1);
  const [lightWashOpacity, setLightWashOpacity] = useState(0);
  const [endFadeOpacity, setEndFadeOpacity] = useState(0);

  // Heart Reveal & Birthday Reveal strictly wait 5000ms after full 3D reveal finishes
  const [heartRevealComplete, setHeartRevealComplete] = useState(false);
  const [heartRevealReady, setHeartRevealReady] = useState(false);
  const [celebrationRevealComplete, setCelebrationRevealComplete] = useState(false);
  const [celebrationReady, setCelebrationReady] = useState(false);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [storyRunId, setStoryRunId] = useState(0);

  // Mutable ref bridge read inside the WebGL rAF loop
  const directorRef = useRef({
    stage: "welcome" as StoryStage,
    sceneElapsed: 0,
    totalElapsed: 0,
    walkCycle: 0,
    washIntensity: 0,
    endFade: 0,
    isMindYukuGuess: true,
    replySpeechDone: false,
    yesTriggeredTransition: false,
    noTriggeredTransition: false,
    mindTriggeredTransition: false,
    mindBloomPlayed: false,
    portalStarted: false,
    portalFinished: false,
    celebrationStarted: false,
    departureBellPlayed: false,
    departureEndTriggered: false,
    heartRevealStarted: false,
    orbitAutoFinished: false,
    resetRequested: false,
  });

  const galleryPhotos = useMemo(() => [centerHeartPortrait, ...heartCollagePhotos], []);

  useEffect(() => {
    const engine = new StoryAudioEngine();
    const voice = new CartoonVoiceController(engine);
    audioEngineRef.current = engine;
    voiceRef.current = voice;
    return () => {
      voice.dispose();
      voiceRef.current = null;
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  // Automatic scene-wise music crossfading + bird ambience when in garden
  useEffect(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    if (stage === "welcome") return;

    engine.setMood(stageToAudioMood(stage));
    const inGarden =
      stage === "scene1_garden" ||
      stage === "scene2_butterfly" ||
      stage === "scene3_question" ||
      stage === "scene3_yes_input" ||
      stage === "scene3_yes_reply" ||
      stage === "scene3_no_reply" ||
      stage === "scene4_mind_question" ||
      stage === "scene4_mind_yes_input" ||
      stage === "scene4_mind_yes_reply" ||
      stage === "scene4_mind_no_reply" ||
      stage === "scene6_departure";
    engine.setGardenAmbience(inGarden);
  }, [stage]);

  // Animated Cartoon Boy Speech + Lip-Sync & Synchronized UI Steps
  useEffect(() => {
    const voice = voiceRef.current;
    if (!voice) return;

    if (stage === "scene3_question") {
      setQuestionStep(1);
      setQuestionButtonsVisible(false);
      voice.speakDialogueSequence(
        [
          { text: "Hey Yuku... ❤️", mood: "happy", pauseAfterMs: 320 },
          { text: "Do you know what's inside my heart?", mood: "ask", pauseAfterMs: 140 },
        ],
        {
          onLineStart: (idx) => {
            setQuestionStep(idx === 0 ? 1 : 2);
          },
          onComplete: () => {
            setQuestionStep(2);
            setQuestionButtonsVisible(true);
          },
        },
      );
      return () => voice.stop();
    }

    if (stage === "scene3_yes_input") {
      voice.speakDialogueSequence([
        {
          text: "Oh really? Then tell me... what do you think is inside my heart?",
          mood: "ask",
          pauseAfterMs: 120,
        },
      ]);
      return () => voice.stop();
    }

    if (stage === "scene3_yes_reply") {
      directorRef.current.replySpeechDone = false;
      const lines = isCorrectNameGuess
        ? [
            { text: "WOOOOW! You know me so well!", mood: "yay" as const, pauseAfterMs: 180 },
            {
              text: "You're absolutely right! Who else could possibly be inside my heart, if not you?",
              mood: "loving" as const,
              pauseAfterMs: 260,
            },
          ]
        : [
            {
              text: "Aww, sweet guess! Come closer and see who's actually in my heart...",
              mood: "loving" as const,
              pauseAfterMs: 280,
            },
          ];
      voice.speakDialogueSequence(lines, {
        onComplete: () => {
          directorRef.current.replySpeechDone = true;
        },
      });
      return () => voice.stop();
    }

    if (stage === "scene3_no_reply") {
      setNoSpeechStep(1);
      directorRef.current.replySpeechDone = false;
      voice.speakDialogueSequence(
        [
          {
            text: "Haha! No worries! It's okay... let me show you!",
            mood: "oops",
            pauseAfterMs: 240,
          },
          {
            text: "Look! There's something very special in here!",
            mood: "loving",
            pauseAfterMs: 280,
          },
        ],
        {
          onLineStart: (idx) => setNoSpeechStep(idx === 0 ? 1 : 2),
          onComplete: () => {
            directorRef.current.replySpeechDone = true;
          },
        },
      );
      return () => voice.stop();
    }

    if (stage === "scene4_mind_question") {
      setMindQuestionStep(1);
      setMindButtonsVisible(false);
      voice.speakDialogueSequence(
        [
          { text: mindSurpriseCopy.lead, mood: "ask", pauseAfterMs: 300 },
          { text: mindSurpriseCopy.question, mood: "ask", pauseAfterMs: 140 },
        ],
        {
          onLineStart: (idx) => {
            setMindQuestionStep(idx === 0 ? 1 : 2);
          },
          onComplete: () => {
            setMindQuestionStep(2);
            setMindButtonsVisible(true);
          },
        },
      );
      return () => voice.stop();
    }

    if (stage === "scene4_mind_yes_input") {
      voice.speakDialogueSequence([
        { text: mindSurpriseCopy.yesPrompt, mood: "ask", pauseAfterMs: 120 },
      ]);
      return () => voice.stop();
    }

    if (stage === "scene4_mind_yes_reply") {
      directorRef.current.replySpeechDone = false;
      const lines = isMindYukuGuess
        ? [
            { text: mindSurpriseCopy.yesCorrectTitle, mood: "yay" as const, pauseAfterMs: 180 },
            { text: mindSurpriseCopy.yesCorrectLine1, mood: "yay" as const, pauseAfterMs: 180 },
            { text: mindSurpriseCopy.yesCorrectLine2, mood: "loving" as const, pauseAfterMs: 260 },
          ]
        : [
            { text: mindSurpriseCopy.yesOtherLine1, mood: "happy" as const, pauseAfterMs: 180 },
            { text: mindSurpriseCopy.yesOtherLine2, mood: "yay" as const, pauseAfterMs: 260 },
          ];
      voice.speakDialogueSequence(lines, {
        onComplete: () => {
          directorRef.current.replySpeechDone = true;
        },
      });
      return () => voice.stop();
    }

    if (stage === "scene4_mind_no_reply") {
      setMindNoStep(1);
      directorRef.current.replySpeechDone = false;
      voice.speakDialogueSequence(
        [
          { text: mindSurpriseCopy.noLine1, mood: "oops", pauseAfterMs: 200 },
          { text: mindSurpriseCopy.noLine2, mood: "yay", pauseAfterMs: 260 },
        ],
        {
          onLineStart: (idx) => setMindNoStep(idx === 0 ? 1 : 2),
          onComplete: () => {
            directorRef.current.replySpeechDone = true;
          },
        },
      );
      return () => voice.stop();
    }

    if (stage === "scene6_departure") {
      setDepartureSpeechStep(1);
      voice.speakDialogueSequence(
        [
          { text: "Well... enough surprises for now!", mood: "happy", pauseAfterMs: 220 },
          { text: "Chalo, ab tumse milne chalte hain!", mood: "yay", pauseAfterMs: 140 },
        ],
        {
          onLineStart: (idx) => setDepartureSpeechStep(idx === 0 ? 1 : 2),
        },
      );
      return () => voice.stop();
    }

    voice.stop();
    return undefined;
  }, [stage, isCorrectNameGuess, isMindYukuGuess]);

  // Wait EXACTLY 5000ms AFTER the 3D Heart opening finishes before fading in BOTH text & CONTINUE ❤️ together
  useEffect(() => {
    if (stage !== "heart_reveal" || !heartRevealComplete) {
      setHeartRevealReady(false);
      return;
    }
    setHeartRevealReady(false);
    const timer = window.setTimeout(() => setHeartRevealReady(true), 5000);
    return () => window.clearTimeout(timer);
  }, [stage, heartRevealComplete]);

  // Wait EXACTLY 5000ms AFTER the full 3D Birthday Celebration reveal finishes before fading in BOTH messages & CONTINUE ❤️ together
  useEffect(() => {
    if (stage !== "scene5_celebration" || !celebrationRevealComplete) {
      setCelebrationReady(false);
      return;
    }
    setCelebrationReady(false);
    const timer = window.setTimeout(() => setCelebrationReady(true), 5000);
    return () => window.clearTimeout(timer);
  }, [stage, celebrationRevealComplete]);

  // Sync React stage -> WebGL director ref
  useEffect(() => {
    const d = directorRef.current;
    if (d.stage !== stage) {
      d.stage = stage;
      d.sceneElapsed = 0;
      if (stage === "scene3_yes_reply") {
        d.yesTriggeredTransition = false;
      }
      if (stage === "scene3_no_reply") {
        d.noTriggeredTransition = false;
      }
      if (stage === "scene4_mind_yes_reply" || stage === "scene4_mind_no_reply") {
        d.mindTriggeredTransition = false;
        d.mindBloomPlayed = false;
      }
      if (stage === "scene4_mind_portal") {
        d.portalStarted = false;
        d.portalFinished = false;
      }
      if (stage === "scene5_celebration") {
        d.celebrationStarted = false;
        setCelebrationRevealComplete(false);
        setCelebrationReady(false);
      }
      if (stage === "scene6_departure") {
        d.departureBellPlayed = false;
        d.departureEndTriggered = false;
        d.endFade = 0;
        setEndFadeOpacity(0);
      }
      if (stage === "heart_reveal") {
        d.heartRevealStarted = false;
        d.orbitAutoFinished = false;
        setHeartRevealComplete(false);
        setHeartRevealReady(false);
      }
    }
  }, [stage]);

  // Lock body scroll for immersive full-screen story cinema
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Keyboard navigation when fullscreen heart gallery is open
  useEffect(() => {
    if (galleryIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGalleryIndex(null);
      else if (e.key === "ArrowRight")
        setGalleryIndex((c) => (c === null ? null : (c + 1) % galleryPhotos.length));
      else if (e.key === "ArrowLeft")
        setGalleryIndex((c) =>
          c === null ? null : (c - 1 + galleryPhotos.length) % galleryPhotos.length,
        );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [galleryIndex, galleryPhotos.length]);

  const handleStartFromWelcome = useCallback(() => {
    audioEngineRef.current?.unlockAndStart("garden");
    audioEngineRef.current?.playClickSparkle(true);
    setStage("scene1_garden");
  }, []);

  const handleChooseYes = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(true);
    setYesAnswerInput("");
    setStage("scene3_yes_input");
  }, []);

  const handleChooseNo = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(false);
    window.setTimeout(() => audioEngineRef.current?.playHeartBloom(), 1700);
    setStage("scene3_no_reply");
  }, []);

  const handleSubmitYesAnswer = useCallback(
    (event?: React.FormEvent) => {
      event?.preventDefault();
      const matchesYuku = isYukuHeartAnswer(yesAnswerInput);
      audioEngineRef.current?.playClickSparkle(true);
      window.setTimeout(() => audioEngineRef.current?.playHeartBloom(), 950);
      setIsCorrectNameGuess(matchesYuku);
      setStage("scene3_yes_reply");
    },
    [yesAnswerInput],
  );

  const handleContinueFromHeart = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(true);
    setGalleryIndex(null);
    setMindYesInput("");
    setStage("scene4_mind_question");
  }, []);

  const handleMindChooseYes = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(true);
    setMindYesInput("");
    setStage("scene4_mind_yes_input");
  }, []);

  const handleMindChooseNo = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(false);
    setStage("scene4_mind_no_reply");
  }, []);

  const handleSubmitMindYesAnswer = useCallback(
    (event?: React.FormEvent) => {
      event?.preventDefault();
      const matchesYuku = isYukuHeartAnswer(mindYesInput);
      audioEngineRef.current?.playClickSparkle(matchesYuku);
      directorRef.current.isMindYukuGuess = matchesYuku;
      setIsMindYukuGuess(matchesYuku);
      setStage("scene4_mind_yes_reply");
    },
    [mindYesInput],
  );

  const handleContinueFromCelebration = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(true);
    setStage("scene6_departure");
  }, []);

  const handleReplayFromEnd = useCallback(() => {
    voiceRef.current?.stop();
    audioEngineRef.current?.playClickSparkle(true);
    const d = directorRef.current;
    d.stage = "welcome";
    d.sceneElapsed = 0;
    d.walkCycle = 0;
    d.washIntensity = 0;
    d.endFade = 0;
    d.replySpeechDone = false;
    d.yesTriggeredTransition = false;
    d.noTriggeredTransition = false;
    d.mindTriggeredTransition = false;
    d.mindBloomPlayed = false;
    d.portalStarted = false;
    d.portalFinished = false;
    d.celebrationStarted = false;
    d.departureBellPlayed = false;
    d.departureEndTriggered = false;
    d.heartRevealStarted = false;
    d.orbitAutoFinished = false;
    d.resetRequested = true;
    setLightWashOpacity(0);
    setEndFadeOpacity(0);
    setHeartRevealComplete(false);
    setHeartRevealReady(false);
    setCelebrationRevealComplete(false);
    setCelebrationReady(false);
    setQuestionButtonsVisible(false);
    setMindButtonsVisible(false);
    setYesAnswerInput("");
    setMindYesInput("");
    setGalleryIndex(null);
    setStage("welcome");
    setStoryRunId((v) => v + 1);
  }, []);

  // =========================================================================
  // MAIN THREE.JS WEBGL CINEMA SCENE INITIALIZATION & RENDER LOOP
  // =========================================================================
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    // Software WebGL check from GPU renderer string (never UA)
    let isSoftwareGl = false;
    let webglSupported = true;
    try {
      const probeCanvas = document.createElement("canvas");
      const gl2 = probeCanvas.getContext("webgl2");
      const gl = gl2 || probeCanvas.getContext("webgl");
      if (!gl) {
        webglSupported = false;
      } else {
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? "");
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      webglSupported = false;
    }

    if (!webglSupported) {
      setWebglUnavailable(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobileViewport = width < 768;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    const onContextRestored = () => {
      setWebglUnavailable(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const scene = new THREE.Scene();
    scene.background = _bgGardenColor;
    const fog = new THREE.FogExp2(_fogGardenColor.getHex(), 0.015);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 160);
    camera.position.set(-14.2, 2.5, isMobileViewport ? 7.2 : 5.8);
    _lookCurrent.set(-10.2, 1.2, pathCenterZ(-10.2));
    camera.lookAt(_lookCurrent);

    // Cinematic 3-Point Warm Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffdae3, 0x324732, 0.86);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xffe1b8, 2.1);
    sunKeyLight.position.set(10, 15, 9);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 1;
    sunKeyLight.shadow.camera.far = 48;
    sunKeyLight.shadow.camera.left = -18;
    sunKeyLight.shadow.camera.right = 18;
    sunKeyLight.shadow.camera.top = 18;
    sunKeyLight.shadow.camera.bottom = -18;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const pinkRimLight = new THREE.DirectionalLight(0xff9cc0, 0.82);
    pinkRimLight.position.set(-9, 6, -9);
    scene.add(pinkRimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // 1. Countryside Garden World
    const gardenWorld = createGardenWorld(maxAnisotropy, isMobileViewport);
    scene.add(gardenWorld.group);

    // 2. Semi-Realistic 3D Boy & Vintage Bicycle
    const boyRig = createBicycleBoyRig(maxAnisotropy);
    scene.add(boyRig.root);

    // 3. 3D Photo Heart Sanctuary Group
    const heartStageGroup = new THREE.Group();
    heartStageGroup.position.set(0, 0.25, 0);
    heartStageGroup.visible = false;
    scene.add(heartStageGroup);

    const photoHeart = createPhotoHeartSculpture(
      heartCollagePhotos,
      centerHeartPortrait,
      maxAnisotropy,
      isMobileViewport,
    );
    heartStageGroup.add(photoHeart.group);

    const hSparkCount = isMobileViewport ? 90 : 170;
    const hSparkPos = new Float32Array(hSparkCount * 3);
    for (let i = 0; i < hSparkCount; i++) {
      hSparkPos[i * 3] = (Math.random() - 0.5) * 14;
      hSparkPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      hSparkPos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    const hSparkGeo = new THREE.BufferGeometry();
    hSparkGeo.setAttribute("position", new THREE.BufferAttribute(hSparkPos, 3));
    const hSparkMat = new THREE.PointsMaterial({
      color: 0xffb3c8,
      size: 0.075,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hSparkPoints = new THREE.Points(hSparkGeo, hSparkMat);
    heartStageGroup.add(hSparkPoints);

    // 4. Dreamy 3D Mind Portal & Volumetric Inner-Mind Tunnel (scene4_mind_portal)
    const mindPortal = createMindPortal(isMobileViewport);
    mindPortal.group.visible = false;
    scene.add(mindPortal.group);

    // 5. Welcome Start Page: Floating 3D Hearts & Golden-Pink Sparkles around Boy
    const welcomeDecorGroup = new THREE.Group();
    const welcomeHeartGeo = createWelcomeHeartGeometry();
    const welcomeHeartMats = [
      new THREE.MeshPhysicalMaterial({
        color: 0xff8bb7,
        emissive: new THREE.Color(0xff4f8b),
        emissiveIntensity: 0.72,
        roughness: 0.2,
        metalness: 0.12,
        clearcoat: 0.85,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0xd9a8ff,
        emissive: new THREE.Color(0x9a64e8),
        emissiveIntensity: 0.65,
        roughness: 0.24,
        metalness: 0.14,
        clearcoat: 0.85,
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0xf4cf84,
        emissive: new THREE.Color(0xd18f38),
        emissiveIntensity: 0.62,
        roughness: 0.2,
        metalness: 0.45,
        clearcoat: 0.85,
      }),
    ];
    const welcomeHearts: Array<{
      mesh: THREE.Mesh;
      baseX: number;
      baseY: number;
      baseZ: number;
      speed: number;
      amp: number;
      phase: number;
      scale: number;
    }> = [];
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(welcomeHeartGeo, welcomeHeartMats[i % welcomeHeartMats.length]!);
      const angle = (i / 12) * Math.PI * 2;
      const radius = 1.25 + (i % 3) * 0.55;
      welcomeDecorGroup.add(mesh);
      welcomeHearts.push({
        mesh,
        baseX: Math.cos(angle) * radius,
        baseY: 0.75 + (i % 4) * 0.36,
        baseZ: Math.sin(angle) * radius * 0.75,
        speed: 0.8 + (i % 5) * 0.18,
        amp: 0.14 + (i % 3) * 0.06,
        phase: i * 0.75,
        scale: 0.36 + (i % 3) * 0.11,
      });
    }
    const wGlowTex = createParticleGlowTexture();
    const wSparkCount = isMobileViewport ? 36 : 70;
    const wSparkPos = new Float32Array(wSparkCount * 3);
    for (let i = 0; i < wSparkCount; i++) {
      wSparkPos[i * 3] = (Math.random() - 0.5) * 6.5;
      wSparkPos[i * 3 + 1] = 0.2 + Math.random() * 2.6;
      wSparkPos[i * 3 + 2] = (Math.random() - 0.5) * 5.0;
    }
    const wSparkGeo = new THREE.BufferGeometry();
    wSparkGeo.setAttribute("position", new THREE.BufferAttribute(wSparkPos, 3));
    const wSparkMat = new THREE.PointsMaterial({
      map: wGlowTex,
      color: 0xffd2e6,
      size: 0.14,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wSparkPoints = new THREE.Points(wSparkGeo, wSparkMat);
    welcomeDecorGroup.add(wSparkPoints);
    scene.add(welcomeDecorGroup);

    // 6. Scene 5: Grand 3D Birthday Celebration Stage (reusing photo1)
    const celebrationStage = createBirthdayCelebrationStage(
      photo1,
      maxAnisotropy,
      isMobileViewport,
    );
    celebrationStage.group.visible = false;
    scene.add(celebrationStage.group);

    // Interactive OrbitControls for Heart Reveal
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 5.4;
    controls.maxDistance = 13.5;
    controls.minAzimuthAngle = -0.68;
    controls.maxAzimuthAngle = 0.68;
    controls.minPolarAngle = 1.05;
    controls.maxPolarAngle = 2.02;
    controls.enabled = false;

    let userInteractingOrbit = false;
    const onOrbitStart = () => {
      userInteractingOrbit = true;
    };
    controls.addEventListener("start", onOrbitStart);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for 3D Photo Heart hover & fullscreen view
    const raycaster = new THREE.Raycaster();
    let lastHoverCheck = 0;

    const updateMouseNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (directorRef.current.stage !== "heart_reveal") {
        renderer.domElement.style.cursor = "default";
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(photoHeart.interactiveMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0]!.object.userData["galleryIndex"] as number | undefined;
        photoHeart.setHoveredPhotoIndex(idx ?? null);
        renderer.domElement.style.cursor = "pointer";
      } else {
        photoHeart.setHoveredPhotoIndex(null);
        renderer.domElement.style.cursor = controls.enabled ? "grab" : "default";
      }
    };

    let pointerDownPos: [number, number] | null = null;
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = [e.clientX, e.clientY];
    };

    const onPointerUp = (e: PointerEvent) => {
      if (directorRef.current.stage !== "heart_reveal" || !pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos[0], e.clientY - pointerDownPos[1]);
      pointerDownPos = null;
      if (dist > 8) return;

      updateMouseNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(photoHeart.interactiveMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0]!.object.userData["galleryIndex"] as number | undefined;
        if (typeof idx === "number") {
          audioEngineRef.current?.playClickSparkle(true);
          setGalleryIndex(idx);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const handleResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync =
        typeof gl.fenceSync === "function" ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastCaptionShown = false;
    let lastCelebrationDone = false;

    const computePathYaw = (x: number) => {
      const slopeDz = pathCenterZ(x + 0.25) - pathCenterZ(x);
      return -Math.atan2(slopeDz, 0.25);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const d = directorRef.current;
      d.totalElapsed += delta;
      d.sceneElapsed += delta;
      const elapsed = d.totalElapsed;

      const curW = container.clientWidth || window.innerWidth;
      const curH = container.clientHeight || window.innerHeight;
      const aspect = curW / Math.max(1, curH);
      const mobileFactor = aspect < 0.85 ? 1.32 : aspect < 1.1 ? 1.15 : 1.0;

      if (d.resetRequested) {
        d.resetRequested = false;
        controls.enabled = false;
        userInteractingOrbit = false;
        lastCaptionShown = false;
        lastCelebrationDone = false;
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = true;
        camera.fov = 45;
        camera.updateProjectionMatrix();
        fog.color.copy(_fogGardenColor);
        fog.density = 0.015;
        scene.background = _bgGardenColor;
      }

      // Parked bicycle position beside shade tree at PARKED_BIKE_X
      const parkedBikeZ = pathCenterZ(PARKED_BIKE_X) - 0.55;
      const parkedBikeY = groundHeightAt(PARKED_BIKE_X, parkedBikeZ);
      const parkedBikeYaw = computePathYaw(PARKED_BIKE_X);

      // Stand-beside-bicycle world position
      const cosPB = Math.cos(parkedBikeYaw);
      const sinPB = Math.sin(parkedBikeYaw);
      const standBesideBikeX = PARKED_BIKE_X + 0.05 * cosPB + 0.54 * sinPB;
      const standBesideBikeZ = parkedBikeZ - 0.05 * sinPB + 0.54 * cosPB;
      const standBesideBikeY = groundHeightAt(standBesideBikeX, standBesideBikeZ);

      // Smoothly shift lighting tint for welcome vs twilight-mind vs morning garden
      const isWelcome = d.stage === "welcome";
      const isMindMood =
        d.stage === "scene4_mind_question" ||
        d.stage === "scene4_mind_yes_input" ||
        d.stage === "scene4_mind_yes_reply" ||
        d.stage === "scene4_mind_no_reply" ||
        d.stage === "scene4_mind_portal";
      hemiLight.color.lerp(
        isMindMood ? _hemiSkyMind : isWelcome ? _hemiSkyWelcome : _hemiSkyGarden,
        1 - Math.exp(-3.5 * delta),
      );
      pinkRimLight.color.lerp(
        isMindMood ? _rimMindColor : isWelcome ? _rimWelcomeColor : _rimGardenColor,
        1 - Math.exp(-3.5 * delta),
      );

      // ===================================================================
      // WELCOME: New 3D Start Page with Waving Boy, Butterflies, Flowers, Floating 3D Hearts & NO Photos
      // ===================================================================
      if (d.stage === "welcome") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = true;
        controls.enabled = false;
        fog.color.copy(_fogGardenColor);
        fog.density = 0.015;
        scene.background = _bgGardenColor;

        const welcomeX = standBesideBikeX;
        const welcomeZ = standBesideBikeZ;
        const welcomeY = standBesideBikeY;

        _boyPos.set(welcomeX, welcomeY, welcomeZ);
        _bikePos.set(PARKED_BIKE_X, parkedBikeY, parkedBikeZ);

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw: parkedBikeYaw,
          boyPos: _boyPos,
          boyYaw: -Math.PI / 2,
          walkCycle: 0,
          speed: 0,
          mode: "standing",
          mountT: 0,
          dismountT: 1,
          turnT: 1,
          headYawOffset: Math.sin(elapsed * 0.8) * 0.08,
          headPitchOffset: 0.04,
          breezeStrength: 0.45,
          expression: "smiling",
          heartPulseScale: 0,
        });

        welcomeDecorGroup.position.set(welcomeX, welcomeY, welcomeZ);
        for (let i = 0; i < welcomeHearts.length; i++) {
          const wh = welcomeHearts[i]!;
          const t = elapsed * wh.speed + wh.phase;
          wh.mesh.position.set(
            wh.baseX + Math.sin(t * 0.7) * 0.14,
            wh.baseY + Math.sin(t) * wh.amp,
            wh.baseZ + Math.cos(t * 0.8) * 0.12,
          );
          wh.mesh.rotation.y = elapsed * 0.9 + wh.phase;
          wh.mesh.scale.setScalar(wh.scale * (0.9 + Math.sin(t * 1.4) * 0.12));
        }
        wSparkPoints.rotation.y = elapsed * 0.08;

        const sweepX = Math.sin(elapsed * 0.35) * 0.36;
        _camTargetPos.set(
          welcomeX + (isMobileViewport ? 0.05 : -0.18) + sweepX,
          welcomeY + (isMobileViewport ? 1.56 : 1.52),
          (welcomeZ + (isMobileViewport ? 4.35 : 3.65)) * mobileFactor,
        );
        _camTargetLook.set(
          welcomeX + (isMobileViewport ? 0 : -0.1),
          welcomeY + (isMobileViewport ? 1.18 : 1.24),
          welcomeZ,
        );
        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.2 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.6 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(welcomeX, welcomeY + 1.25, welcomeZ);
        _heroFlyTarget.set(
          welcomeX + 0.78 + Math.cos(elapsed * 1.7) * 0.34,
          welcomeY + 1.56 + Math.sin(elapsed * 2.3) * 0.18,
          welcomeZ + 0.42,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
        });
      }
      // ===================================================================
      // SCENE 1: A BEAUTIFUL MAGICAL GARDEN + WALKING + FLOWER ADMIRING
      // ===================================================================
      else if (d.stage === "scene1_garden") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;
        fog.color.copy(_fogGardenColor);
        fog.density = 0.015;
        scene.background = _bgGardenColor;

        const se = d.sceneElapsed;
        const walkProgress = THREE.MathUtils.smoothstep(se, 1.1, 4.65);
        const boyX = THREE.MathUtils.lerp(BOY_ENTER_X, FLOWERS_SPOT_X, walkProgress);
        const boyZ = pathCenterZ(boyX);
        const boyY = groundHeightAt(boyX, boyZ);
        const isAdmiring = se >= 4.65;
        const admireTurn = THREE.MathUtils.smoothstep(se, 4.6, 5.4);

        if (!isAdmiring && se >= 1.1) {
          d.walkCycle += delta * 7.8;
        }

        _boyPos.set(boyX, boyY, boyZ);
        _bikePos.set(PARKED_BIKE_X, parkedBikeY, parkedBikeZ);

        const pathYaw = computePathYaw(boyX);
        const targetYaw = isAdmiring
          ? THREE.MathUtils.lerp(pathYaw, -Math.PI * 0.34, admireTurn)
          : pathYaw;

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw: parkedBikeYaw,
          boyPos: _boyPos,
          boyYaw: targetYaw,
          walkCycle: d.walkCycle,
          speed: isAdmiring ? 0 : 1.7,
          mode: isAdmiring ? "admiringFlowers" : "walking",
          mountT: 0,
          dismountT: 0,
          turnT: 0,
          breezeStrength: 0.45,
          expression: isAdmiring ? "smiling" : "happy",
          heartPulseScale: 0,
        });

        const camIntroT = THREE.MathUtils.smoothstep(se, 0, 2.5);
        _camTargetPos.set(
          THREE.MathUtils.lerp(-15.5, boyX + 3.2, camIntroT),
          THREE.MathUtils.lerp(2.75, 1.85, camIntroT),
          (boyZ + THREE.MathUtils.lerp(6.4, 4.6, camIntroT)) * mobileFactor,
        );
        _camTargetLook.set(
          THREE.MathUtils.lerp(-9.5, boyX + 0.3, camIntroT),
          1.22,
          boyZ + (isAdmiring ? 0.55 : 0),
        );

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.4 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.8 * delta));
        camera.lookAt(_lookCurrent);

        _heroFlyTarget.set(
          FLOWERS_SPOT_X + 1.2 + Math.sin(elapsed * 1.4) * 0.45,
          boyY + 1.25 + Math.sin(elapsed * 2.2) * 0.18,
          boyZ + 1.45,
        );
        gardenWorld.update(elapsed, delta, {
          heroButterflyTarget: _heroFlyTarget,
        });

        if (se >= 6.8) {
          d.stage = "scene2_butterfly";
          d.sceneElapsed = 0;
          setStage("scene2_butterfly");
        }
      }
      // ===================================================================
      // SCENE 2: MAGICAL BUTTERFLY FLIES AROUND HIM & LEADS TO PARKED BIKE
      // (CRITICAL: DOES NOT SIT ON BICYCLE!)
      // ===================================================================
      else if (d.stage === "scene2_butterfly") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        controls.enabled = false;

        const se = d.sceneElapsed;
        const followT = THREE.MathUtils.smoothstep(se, 2.65, 6.75);
        const boyX = THREE.MathUtils.lerp(FLOWERS_SPOT_X, standBesideBikeX, followT);
        const boyZ = THREE.MathUtils.lerp(pathCenterZ(FLOWERS_SPOT_X), standBesideBikeZ, followT);
        const boyY = groundHeightAt(boyX, boyZ);
        const isFollowing = se >= 2.65;
        const turnToCamera = THREE.MathUtils.smoothstep(se, 6.1, 6.8);

        if (isFollowing && followT < 0.99) {
          d.walkCycle += delta * 8.2;
        }

        _boyPos.set(boyX, boyY, boyZ);
        _bikePos.set(PARKED_BIKE_X, parkedBikeY, parkedBikeZ);

        if (!isFollowing) {
          const orbitAngle = se * 3.4;
          _heroFlyTarget.set(
            boyX + 0.34 + Math.cos(orbitAngle) * 0.46,
            boyY + 1.48 + Math.sin(orbitAngle * 1.6) * 0.22,
            boyZ + Math.sin(orbitAngle) * 0.52,
          );
        } else {
          const leadX = THREE.MathUtils.lerp(boyX + 1.0, PARKED_BIKE_X + 0.45, followT);
          const leadZ = pathCenterZ(leadX) + Math.sin(elapsed * 4.0) * 0.42;
          _heroFlyTarget.set(
            leadX,
            groundHeightAt(leadX, leadZ) + 1.42 + Math.sin(elapsed * 5.2) * 0.2,
            leadZ,
          );
        }

        const trackYaw = Math.sin(se * 2.1) * 0.28 * (1 - followT);
        const pathYaw = computePathYaw(boyX);
        const targetYaw = isFollowing
          ? THREE.MathUtils.lerp(pathYaw, -Math.PI / 2, turnToCamera)
          : -Math.PI * 0.22;

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw: parkedBikeYaw,
          boyPos: _boyPos,
          boyYaw: targetYaw,
          walkCycle: d.walkCycle,
          speed: isFollowing && followT < 0.99 ? 1.85 : 0,
          mode: isFollowing && followT < 0.98 ? "followingButterfly" : "standing",
          mountT: 0,
          dismountT: 0,
          turnT: turnToCamera,
          headYawOffset: trackYaw,
          headPitchOffset: isFollowing ? 0.08 : 0.14,
          breezeStrength: 0.5,
          expression: "smiling",
          heartPulseScale: 0,
        });

        _camTargetPos.set(
          boyX + THREE.MathUtils.lerp(2.2, 0.15, followT),
          THREE.MathUtils.lerp(1.75, 1.56, followT),
          (boyZ + THREE.MathUtils.lerp(3.6, 3.4, followT)) * mobileFactor,
        );
        _camTargetLook.set(
          THREE.MathUtils.lerp(boyX + 0.25, standBesideBikeX, followT * 0.8),
          boyY + 1.24,
          boyZ,
        );

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.6 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.0 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(boyX, boyY + 1.15, boyZ);
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
        });

        if (se >= 7.0) {
          d.stage = "scene3_question";
          d.sceneElapsed = 0;
          setStage("scene3_question");
        }
      }
      // ===================================================================
      // SCENE 3 & SCENE 4 (MIND QUESTION: ZERO PHOTO1 BEFORE SELECTION + MYSTERIOUS ATMOSPHERE)
      // ===================================================================
      else if (
        d.stage === "scene3_question" ||
        d.stage === "scene3_yes_input" ||
        d.stage === "scene3_yes_reply" ||
        d.stage === "scene3_no_reply" ||
        d.stage === "scene4_mind_question" ||
        d.stage === "scene4_mind_yes_input" ||
        d.stage === "scene4_mind_yes_reply" ||
        d.stage === "scene4_mind_no_reply"
      ) {
        const isMindStage =
          d.stage === "scene4_mind_question" ||
          d.stage === "scene4_mind_yes_input" ||
          d.stage === "scene4_mind_yes_reply" ||
          d.stage === "scene4_mind_no_reply";

        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        if (isMindStage) {
          fog.color.lerp(_fogMindColor, 1 - Math.exp(-3.0 * delta));
          fog.density = THREE.MathUtils.damp(fog.density, 0.024, 3.0, delta);
          scene.background = _bgMindColor;
        } else {
          fog.color.copy(_fogGardenColor);
          fog.density = 0.015;
          scene.background = _bgGardenColor;
        }

        _bikePos.set(PARKED_BIKE_X, parkedBikeY, parkedBikeZ);
        _boyPos.set(standBesideBikeX, standBesideBikeY, standBesideBikeZ);

        const isYesHeart = d.stage === "scene3_yes_reply" && d.sceneElapsed > 1.75;
        const isNoHeart = d.stage === "scene3_no_reply" && d.sceneElapsed > 1.75;
        const heartActive = isYesHeart || isNoHeart;

        const heartPulseScale = heartActive
          ? THREE.MathUtils.clamp((d.sceneElapsed - 1.75) / 1.45, 0, 1) * 2.15
          : 0;

        let expression: BoyExpression = "happy";
        let mode: BoyPoseMode = "standing";
        let gestureHint: BoyGestureHint = "idle";

        const talkLevel = voiceRef.current?.getLipSyncLevel() ?? 0;

        if (d.stage === "scene3_question") {
          expression = "smiling";
          gestureHint = "ask";
        } else if (d.stage === "scene3_yes_input") {
          expression = "smiling";
          gestureHint = talkLevel > 0.05 ? "ask" : "listen";
        } else if (d.stage === "scene3_yes_reply") {
          expression = d.sceneElapsed < 1.75 ? "excited" : "loving";
          gestureHint = "yay";
          mode = isYesHeart ? "handOnHeart" : "standing";
        } else if (d.stage === "scene3_no_reply") {
          expression = d.sceneElapsed < 1.65 ? "surprised" : "loving";
          gestureHint = d.sceneElapsed < 1.65 ? "oops" : "idle";
          mode = isNoHeart ? "handOnHeart" : "standing";
        } else if (d.stage === "scene4_mind_question") {
          expression = "smiling";
          gestureHint = "ask";
        } else if (d.stage === "scene4_mind_yes_input") {
          expression = "happy";
          gestureHint = talkLevel > 0.05 ? "ask" : "listen";
        } else if (d.stage === "scene4_mind_yes_reply") {
          if (d.isMindYukuGuess) {
            expression = d.sceneElapsed < 1.85 ? "excited" : "loving";
            gestureHint = "yay";
          } else {
            expression = "smiling";
            gestureHint = "ask";
          }
        } else if (d.stage === "scene4_mind_no_reply") {
          expression = d.sceneElapsed < 1.45 ? "surprised" : "excited";
          gestureHint = d.sceneElapsed < 1.45 ? "oops" : "yay";
        }

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw: parkedBikeYaw,
          boyPos: _boyPos,
          boyYaw: -Math.PI / 2,
          walkCycle: d.walkCycle,
          speed: 0,
          mode,
          mountT: 0,
          dismountT: 1,
          turnT: 1,
          breezeStrength: 0.4,
          expression,
          heartPulseScale,
          talkingAmount: talkLevel,
          gestureHint,
        });

        const zoomIn = heartActive ? THREE.MathUtils.smoothstep(d.sceneElapsed, 1.9, 3.65) : 0;

        boyRig.chestHeartWorldPos(_heartWorldPos);
        const baseCamZ = standBesideBikeZ + (isMindStage ? 3.15 : 3.25);
        _camTargetPos.set(
          THREE.MathUtils.lerp(standBesideBikeX + 0.08, _heartWorldPos.x, zoomIn),
          THREE.MathUtils.lerp(standBesideBikeY + 1.46, _heartWorldPos.y + 0.03, zoomIn),
          THREE.MathUtils.lerp(baseCamZ * mobileFactor, _heartWorldPos.z + 1.05, zoomIn),
        );
        _camTargetLook.set(
          THREE.MathUtils.lerp(standBesideBikeX, _heartWorldPos.x, zoomIn),
          THREE.MathUtils.lerp(standBesideBikeY + 1.28, _heartWorldPos.y, zoomIn),
          THREE.MathUtils.lerp(standBesideBikeZ, _heartWorldPos.z, zoomIn),
        );

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.9 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.4 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(standBesideBikeX, standBesideBikeY + 1.2, standBesideBikeZ);
        _heroFlyTarget.set(
          standBesideBikeX + 1.15 + Math.cos(elapsed * 1.8) * 0.35,
          standBesideBikeY + 1.55 + Math.sin(elapsed * 2.4) * 0.16,
          standBesideBikeZ + 0.65,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
        });

        // Smooth pink & gold light transition -> Heart Reveal OR Dreamy 3D Mind Portal
        if (d.stage === "scene3_yes_reply") {
          const canAdvance = d.sceneElapsed >= 3.85 && (d.replySpeechDone || d.sceneElapsed >= 6.4);
          const wash = canAdvance
            ? Math.min(1, d.washIntensity + delta * 1.35)
            : THREE.MathUtils.smoothstep(d.sceneElapsed, 2.9, 4.1) * 0.35;
          if (Math.abs(wash - d.washIntensity) > 0.02) {
            d.washIntensity = wash;
            setLightWashOpacity(wash);
          }
          if (canAdvance && wash >= 0.92 && !d.yesTriggeredTransition) {
            d.yesTriggeredTransition = true;
            d.stage = "heart_reveal";
            d.sceneElapsed = 0;
            setStage("heart_reveal");
          }
        } else if (d.stage === "scene3_no_reply") {
          const canAdvance = d.sceneElapsed >= 3.9 && (d.replySpeechDone || d.sceneElapsed >= 6.2);
          const wash = canAdvance
            ? Math.min(1, d.washIntensity + delta * 1.35)
            : THREE.MathUtils.smoothstep(d.sceneElapsed, 2.9, 4.1) * 0.35;
          if (Math.abs(wash - d.washIntensity) > 0.02) {
            d.washIntensity = wash;
            setLightWashOpacity(wash);
          }
          if (canAdvance && wash >= 0.92 && !d.noTriggeredTransition) {
            d.noTriggeredTransition = true;
            d.stage = "heart_reveal";
            d.sceneElapsed = 0;
            setStage("heart_reveal");
          }
        } else if (d.stage === "scene4_mind_yes_reply" || d.stage === "scene4_mind_no_reply") {
          const canEnterPortal =
            d.sceneElapsed >= 2.8 && (d.replySpeechDone || d.sceneElapsed >= 6.6);
          if (d.sceneElapsed >= 2.0 && !d.mindBloomPlayed) {
            d.mindBloomPlayed = true;
            audioEngineRef.current?.playHeartBloom();
          }
          const wash = canEnterPortal ? Math.min(0.68, d.washIntensity + delta * 1.1) : 0;
          if (Math.abs(wash - d.washIntensity) > 0.02) {
            d.washIntensity = wash;
            setLightWashOpacity(wash);
          }
          if (canEnterPortal && d.washIntensity >= 0.58 && !d.mindTriggeredTransition) {
            d.mindTriggeredTransition = true;
            d.stage = "scene4_mind_portal";
            d.sceneElapsed = 0;
            setStage("scene4_mind_portal");
          }
        }
      }
      // ===================================================================
      // SCENE 4B: IMMERSIVE 3D MIND PORTAL & TUNNEL JOURNEY INSIDE HIS MIND
      // ===================================================================
      else if (d.stage === "scene4_mind_portal") {
        gardenWorld.group.visible = false;
        boyRig.root.visible = false;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        welcomeDecorGroup.visible = false;
        mindPortal.group.visible = true;
        controls.enabled = false;

        fog.color.copy(_fogMindColor);
        fog.density = 0.032;
        scene.background = _bgMindColor;

        const se = d.sceneElapsed;
        const portalDuration = 4.2;
        const progress = THREE.MathUtils.clamp(se / portalDuration, 0, 1);

        if (!d.portalStarted) {
          d.portalStarted = true;
          camera.position.set(0, 0.15, 4.9);
          _lookCurrent.set(0, 0, -4.0);
          camera.lookAt(_lookCurrent);
        }

        mindPortal.update(elapsed, delta, progress);

        // Smooth camera dolly into the glowing portal & through the inner-mind tunnel
        const flyEase = THREE.MathUtils.smoothstep(progress, 0.06, 0.96);
        const camZ = THREE.MathUtils.lerp(4.9, -19.5, flyEase);
        const camX = Math.sin(progress * Math.PI * 1.5) * 0.24;
        const camY = Math.cos(progress * Math.PI * 1.2) * 0.16;

        camera.position.set(camX, camY, camZ);
        _lookCurrent.set(camX * 0.4, camY * 0.4, camZ - 6.5);
        camera.lookAt(_lookCurrent);

        // Subtle tunnel speed FOV expansion (45 -> 56 deg)
        const targetFov = THREE.MathUtils.lerp(45, 56, Math.sin(progress * Math.PI * 0.85));
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        // Fade out entrance wash gently, then bloom warm rose-gold near tunnel exit
        if (progress < 0.28) {
          const fadeOut = Math.max(0, d.washIntensity - delta * 1.8);
          d.washIntensity = fadeOut;
          setLightWashOpacity(fadeOut);
        } else if (progress >= 0.78) {
          const exitWash = THREE.MathUtils.smoothstep(progress, 0.78, 0.98);
          d.washIntensity = exitWash;
          setLightWashOpacity(exitWash);
        }

        if (progress >= 1 && !d.portalFinished) {
          d.portalFinished = true;
          camera.fov = 45;
          camera.updateProjectionMatrix();
          audioEngineRef.current?.playCelebrationFanfare();
          d.stage = "scene5_celebration";
          d.sceneElapsed = 0;
          setStage("scene5_celebration");
        }
      }
      // ===================================================================
      // SECTION 6: THE MAGICAL 3D HEART REVEAL (5s DELAY AFTER FULL REVEAL + CLEAR VISIBILITY)
      // ===================================================================
      else if (d.stage === "heart_reveal") {
        gardenWorld.group.visible = false;
        boyRig.root.visible = false;
        heartStageGroup.visible = true;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;

        fog.color.copy(_fogHeartColor);
        fog.density = 0.022;
        scene.background = _bgHeartColor;

        // Position heart slightly higher so text & button below never cover any part of it
        const heartYPos = isMobileViewport ? 0.82 : 0.58;
        const lookYPos = isMobileViewport ? -0.34 : -0.22;
        heartStageGroup.position.set(0, heartYPos, 0);

        if (!d.heartRevealStarted) {
          d.heartRevealStarted = true;
          controls.enabled = false;
          userInteractingOrbit = false;
          lastCaptionShown = false;

          const frontDist = (isMobileViewport ? 11.4 : 8.45) * (aspect < 0.75 ? 1.08 : 1.0);
          camera.position.set(0, 0.35, frontDist);
          _lookCurrent.set(0, lookYPos, 0.2);
          camera.lookAt(_lookCurrent);
          controls.target.copy(_lookCurrent);

          photoHeart.startRevealSequence((idx) => {
            if (idx % 2 === 0) audioEngineRef.current?.playPhotoTick(idx);
          });
        }

        if (d.washIntensity > 0.005) {
          d.washIntensity = Math.max(0, d.washIntensity - delta * 1.15);
          setLightWashOpacity(d.washIntensity);
        } else if (d.washIntensity !== 0) {
          d.washIntensity = 0;
          setLightWashOpacity(0);
        }

        photoHeart.update(elapsed, delta);

        const revState = photoHeart.getRevealState();
        if (revState.complete && !lastCaptionShown) {
          lastCaptionShown = true;
          setHeartRevealComplete(true);
        }

        const baseZ = (isMobileViewport ? 11.6 : 8.55) * (aspect < 0.75 ? 1.08 : 1.0);
        if (!revState.complete) {
          const zCurve = THREE.MathUtils.lerp(
            5.6,
            baseZ,
            THREE.MathUtils.smoothstep(d.sceneElapsed, 0, 3.6),
          );
          _camTargetPos.set(0, 0.38, zCurve);
          _camTargetLook.set(0, lookYPos, 0.2);
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.4 * delta));
          _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.0 * delta));
          camera.lookAt(_lookCurrent);
        } else if (!d.orbitAutoFinished && !userInteractingOrbit) {
          const p = revState.orbitProgress;
          const sweepAngle = Math.sin(p * Math.PI * 2) * 0.4 * (1 - p * 0.25);
          const orbitR = baseZ + Math.sin(p * Math.PI) * 0.6;
          _camTargetPos.set(
            Math.sin(sweepAngle) * orbitR,
            0.38 + Math.sin(p * Math.PI) * 0.3,
            Math.cos(sweepAngle) * orbitR,
          );
          _camTargetLook.set(0, lookYPos, 0.2);
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * delta));
          _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.2 * delta));
          camera.lookAt(_lookCurrent);

          if (p >= 0.995) {
            d.orbitAutoFinished = true;
            controls.target.copy(_camTargetLook);
            controls.enabled = true;
          }
        } else {
          controls.enabled = true;
          controls.update();
        }

        hSparkPoints.rotation.y = elapsed * 0.04;
      }
      // ===================================================================
      // SCENE 5: GRAND 3D BIRTHDAY CELEBRATION STAGE (GRADUAL REVEAL + 5s DELAY)
      // ===================================================================
      else if (d.stage === "scene5_celebration") {
        gardenWorld.group.visible = false;
        boyRig.root.visible = false;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = true;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        if (!d.celebrationStarted) {
          d.celebrationStarted = true;
          lastCelebrationDone = false;
          celebrationStage.startRevealSequence();
        }

        if (Math.abs(camera.fov - 45) > 0.1) {
          camera.fov = THREE.MathUtils.damp(camera.fov, 45, 5, delta);
          camera.updateProjectionMatrix();
        }

        if (d.washIntensity > 0.005) {
          d.washIntensity = Math.max(0, d.washIntensity - delta * 1.15);
          setLightWashOpacity(d.washIntensity);
        } else if (d.washIntensity !== 0) {
          d.washIntensity = 0;
          setLightWashOpacity(0);
        }

        fog.color.copy(_fogCelebrationColor);
        fog.density = 0.024;
        scene.background = _bgCelebrationColor;

        celebrationStage.update(elapsed, delta);

        const cState = celebrationStage.getRevealState();
        if (cState.complete && !lastCelebrationDone) {
          lastCelebrationDone = true;
          setCelebrationRevealComplete(true);
        }

        const se = d.sceneElapsed;
        const orbitAngle = Math.sin(se * 0.28) * 0.22;
        const dist =
          (isMobileViewport ? 10.6 : 7.9) - THREE.MathUtils.smoothstep(se, 0, 2.2) * 0.35;
        _camTargetPos.set(
          Math.sin(orbitAngle) * dist,
          (isMobileViewport ? 0.85 : 0.92) + Math.sin(se * 0.45) * 0.16,
          Math.cos(orbitAngle) * dist,
        );
        // Frame stage slightly higher so bottom text card never overlaps photo1 or cake
        _camTargetLook.set(-0.04, isMobileViewport ? -0.35 : -0.18, 0.15);

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-2.8 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.4 * delta));
        camera.lookAt(_lookCurrent);
      }
      // ===================================================================
      // SCENE 6: LET'S GO MEET HER! ("Chalo, ab tumse milne chalte hain!")
      // Stands beside bike -> Approaches handlebars -> Mounts -> Rides away!
      // ===================================================================
      else if (d.stage === "scene6_departure" || d.stage === "story_end") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.copy(_fogGardenColor);
        fog.density = 0.015;
        scene.background = _bgGardenColor;

        const se = d.sceneElapsed;
        const speechEnd = 3.55;
        const gripEnd = 4.4;
        const mountEnd = 5.75;
        const rideEnd = 13.8;

        const rideT = THREE.MathUtils.clamp((se - mountEnd) / (rideEnd - mountEnd), 0, 1);
        const rideEase = rideT * rideT * (3 - 2 * rideT);

        const currentBikeX = THREE.MathUtils.lerp(PARKED_BIKE_X, RIDE_END_X, rideEase);
        const bikeShiftZ = THREE.MathUtils.lerp(
          -0.55,
          0,
          THREE.MathUtils.smoothstep(rideT, 0, 0.16),
        );
        const currentBikeZ = pathCenterZ(currentBikeX) + bikeShiftZ;
        const currentBikeY = groundHeightAt(currentBikeX, currentBikeZ);
        const bikeYaw = computePathYaw(currentBikeX);

        _bikePos.set(currentBikeX, currentBikeY, currentBikeZ);

        const cosY = Math.cos(bikeYaw);
        const sinY = Math.sin(bikeYaw);
        const toWorld = (lx: number, lz: number): [number, number] => [
          currentBikeX + lx * cosY + lz * sinY,
          currentBikeZ - lx * sinY + lz * cosY,
        ];

        const [standX, standZ] = toWorld(0.05, 0.54);
        const [gripX, gripZ] = toWorld(-0.02, 0.44);
        const [seatX, seatZ] = toWorld(-0.21, 0);

        let boyX = standX;
        let boyZ = standZ;
        let boyYaw = -Math.PI / 2;
        let mode: BoyPoseMode = "standing";
        let mountT = 0;

        if (se < speechEnd) {
          mode = "standing";
        } else if (se < gripEnd) {
          const gT = THREE.MathUtils.smoothstep(se, speechEnd, gripEnd);
          boyX = THREE.MathUtils.lerp(standX, gripX, gT);
          boyZ = THREE.MathUtils.lerp(standZ, gripZ, gT);
          boyYaw = THREE.MathUtils.lerp(-Math.PI / 2, bikeYaw, gT);
          mode = "holdingHandlebars";
        } else if (se < mountEnd) {
          mountT = THREE.MathUtils.clamp((se - gripEnd) / (mountEnd - gripEnd), 0, 1);
          const mEase = THREE.MathUtils.smoothstep(mountT, 0, 1);
          boyX = THREE.MathUtils.lerp(gripX, seatX, mEase);
          boyZ = THREE.MathUtils.lerp(gripZ, seatZ, mEase);
          boyYaw = bikeYaw;
          mode = "mounting";
          if (!d.departureBellPlayed && mountT > 0.35) {
            d.departureBellPlayed = true;
            audioEngineRef.current?.playBikeBell();
          }
        } else {
          boyX = seatX;
          boyZ = seatZ;
          boyYaw = bikeYaw;
          mode = "riding";
        }

        _boyPos.set(boyX, groundHeightAt(boyX, boyZ), boyZ);
        const speed =
          se >= mountEnd
            ? ((RIDE_END_X - PARKED_BIKE_X) * 6 * rideT * (1 - rideT)) / (rideEnd - mountEnd)
            : 0;

        const departureTalk = se < speechEnd ? (voiceRef.current?.getLipSyncLevel() ?? 0) : 0;

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw,
          boyPos: _boyPos,
          boyYaw,
          walkCycle: d.walkCycle,
          speed: Math.max(0, speed),
          mode,
          mountT,
          dismountT: 0,
          turnT: se < speechEnd ? 1 : 0,
          breezeStrength: 0.7 + Math.min(1, speed * 0.28),
          expression: "excited",
          heartPulseScale: 0,
          talkingAmount: departureTalk,
          gestureHint: se < speechEnd ? "yay" : "idle",
        });

        // Cinematic Camera Shots for Scene 6 Departure
        if (se < speechEnd) {
          _camTargetPos.set(standX + 0.12, standBesideBikeY + 1.48, (standZ + 3.2) * mobileFactor);
          _camTargetLook.set(standX, standBesideBikeY + 1.24, standZ);
        } else if (se < mountEnd + 2.2) {
          // Side / Three-Quarter Mount & Takeoff Shot
          _camTargetPos.set(
            currentBikeX + 1.2,
            currentBikeY + 1.65,
            (currentBikeZ + 4.35) * mobileFactor,
          );
          _camTargetLook.set(currentBikeX + 0.15, currentBikeY + 1.18, currentBikeZ);
        } else if (se < mountEnd + 4.6) {
          // Front Joyful Smiling Close-Up Shot while riding
          _camTargetPos.set(
            currentBikeX + 3.35 * mobileFactor,
            currentBikeY + 1.52,
            currentBikeZ + 1.35,
          );
          _camTargetLook.set(currentBikeX + 0.1, currentBikeY + 1.28, currentBikeZ);
        } else {
          // Wide Romantic Rear Horizon Departure Shot -> Heading to Meet Yuku!
          _camTargetPos.set(
            currentBikeX - 3.6 * mobileFactor,
            currentBikeY + 2.1,
            currentBikeZ + 1.2,
          );
          _camTargetLook.set(
            currentBikeX + 3.8,
            currentBikeY + 1.2,
            pathCenterZ(currentBikeX + 3.8),
          );
        }

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.6 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.0 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(currentBikeX, currentBikeY + 1.15, currentBikeZ);
        _heroFlyTarget.set(
          currentBikeX + 1.45,
          currentBikeY + 1.68 + Math.sin(elapsed * 3.8) * 0.25,
          currentBikeZ + 1.1,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
        });

        // Smooth romantic golden-rose fade as he rides off toward Yuku
        if (d.stage === "scene6_departure") {
          const fade = THREE.MathUtils.smoothstep(se, 11.4, 13.6);
          if (Math.abs(fade - d.endFade) > 0.02) {
            d.endFade = fade;
            setEndFadeOpacity(fade);
          }
          if (se >= 13.7 && !d.departureEndTriggered) {
            d.departureEndTriggered = true;
            d.stage = "story_end";
            setEndFadeOpacity(1);
            setStage("story_end");
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      controls.removeEventListener("start", onOrbitStart);
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);

      gardenWorld.dispose();
      boyRig.dispose();
      photoHeart.dispose();
      mindPortal.dispose();
      celebrationStage.dispose();
      welcomeHeartGeo.dispose();
      for (const m of welcomeHeartMats) m.dispose();
      wGlowTex.dispose();
      wSparkGeo.dispose();
      wSparkMat.dispose();
      hSparkGeo.dispose();
      hSparkMat.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [storyRunId]);

  const activePhoto: HeartPhoto | null =
    galleryIndex === null ? null : (galleryPhotos[galleryIndex] ?? null);
  const isCenterActive = galleryIndex === 0;

  return (
    <section className="cinema-shell" aria-label="Yuku's Magical 3D Birthday Surprise">
      {/* Dedicated isolated WebGL canvas container */}
      {!webglUnavailable ? (
        <div ref={canvasMountRef} className="cinema-canvas-mount" />
      ) : (
        <div className="cinema-fallback-bg" aria-hidden="true">
          <div className="cinema-fallback-sun" />
          <div className="cinema-fallback-hill" />
          {stage === "heart_reveal" ? (
            <div className="cinema-fallback-heart-grid">
              <div className="cinema-fallback-center">
                <img src={centerHeartPortrait.src} alt={centerHeartPortrait.title} />
              </div>
              <div className="cinema-fallback-thumbs">
                {heartCollagePhotos.slice(0, 12).map((p) => (
                  <img key={p.id} src={p.src} alt={p.title} />
                ))}
              </div>
            </div>
          ) : stage === "scene5_celebration" ? (
            <div className="cinema-fallback-heart-grid">
              <div className="cinema-fallback-center">
                <img src={photo1} alt="My Birthday Girl, Yuku" />
              </div>
            </div>
          ) : (
            <div className="cinema-fallback-boy">
              <Heart size={42} fill="currentColor" />
            </div>
          )}
        </div>
      )}

      {/* Pink & Golden Light Wash Transition Overlay */}
      {lightWashOpacity > 0.01 ? (
        <div
          className="cinema-light-wash"
          style={{ opacity: lightWashOpacity }}
          aria-hidden="true"
        />
      ) : null}

      {/* SECTION 1: NEW NO-PHOTO 3D START PAGE */}
      {stage === "welcome" ? (
        <BirthdayWelcomePage
          onStartStory={handleStartFromWelcome}
          onHoverInteractive={() => audioEngineRef.current?.playHoverChime()}
        />
      ) : null}

      {/* SCENE 3, SCENE 4 (MIND SURPRISE) & SCENE 6 INTERACTIVE STORY HUD */}
      {stage === "scene3_question" ||
      stage === "scene3_yes_input" ||
      stage === "scene3_yes_reply" ||
      stage === "scene3_no_reply" ||
      stage === "scene4_mind_question" ||
      stage === "scene4_mind_yes_input" ||
      stage === "scene4_mind_yes_reply" ||
      stage === "scene4_mind_no_reply" ||
      stage === "scene6_departure" ? (
        <div className="cinema-story-hud">
          <div className="cinema-bubble" role="status" aria-live="polite">
            {stage === "scene3_question" ? (
              <>
                <p className="cinema-bubble__lead">Hey Yuku...</p>
                {questionStep === 2 ? (
                  <p className="cinema-bubble__follow">
                    Do you know what&apos;s inside my heart? ❤️
                  </p>
                ) : null}
              </>
            ) : null}

            {stage === "scene3_yes_input" ? (
              <p className="cinema-bubble__lead">
                Oh really? Then tell me... what do you think is inside my heart?
              </p>
            ) : null}

            {stage === "scene3_yes_reply" ? (
              isCorrectNameGuess ? (
                <>
                  <p className="cinema-bubble__lead">WOOOOW! You know me so well!</p>
                  <p className="cinema-bubble__follow">
                    You&apos;re absolutely right! Who else could possibly be inside my heart, if not
                    you? ❤️
                  </p>
                </>
              ) : (
                <p className="cinema-bubble__lead">
                  Aww, sweet guess! Come closer and see who&apos;s actually in my heart... ❤️
                </p>
              )
            ) : null}

            {stage === "scene3_no_reply" ? (
              noSpeechStep === 1 ? (
                <p className="cinema-bubble__lead">
                  Haha! No worries! It&apos;s okay... let me show you!
                </p>
              ) : (
                <p className="cinema-bubble__lead">
                  Look! There&apos;s something very special in here! ❤️
                </p>
              )
            ) : null}

            {stage === "scene4_mind_question" ? (
              <>
                <p className="cinema-bubble__lead">{mindSurpriseCopy.lead}</p>
                {mindQuestionStep === 2 ? (
                  <p className="cinema-bubble__follow">{mindSurpriseCopy.question}</p>
                ) : null}
              </>
            ) : null}

            {stage === "scene4_mind_yes_input" ? (
              <p className="cinema-bubble__lead">{mindSurpriseCopy.yesPrompt}</p>
            ) : null}

            {stage === "scene4_mind_yes_reply" ? (
              isMindYukuGuess ? (
                <>
                  <p className="cinema-bubble__lead">{mindSurpriseCopy.yesCorrectTitle}</p>
                  <p className="cinema-bubble__follow">{mindSurpriseCopy.yesCorrectLine1}</p>
                  <p className="cinema-bubble__detail">{mindSurpriseCopy.yesCorrectLine2}</p>
                </>
              ) : (
                <>
                  <p className="cinema-bubble__lead">{mindSurpriseCopy.yesOtherLine1}</p>
                  <p className="cinema-bubble__follow">{mindSurpriseCopy.yesOtherLine2}</p>
                </>
              )
            ) : null}

            {stage === "scene4_mind_no_reply" ? (
              mindNoStep === 1 ? (
                <p className="cinema-bubble__lead">{mindSurpriseCopy.noLine1}</p>
              ) : (
                <>
                  <p className="cinema-bubble__lead">{mindSurpriseCopy.noLine1}</p>
                  <p className="cinema-bubble__follow">{mindSurpriseCopy.noLine2}</p>
                </>
              )
            ) : null}

            {stage === "scene6_departure" ? (
              departureSpeechStep === 1 ? (
                <p className="cinema-bubble__lead">Well... enough surprises for now!</p>
              ) : (
                <>
                  <p className="cinema-bubble__lead">Well... enough surprises for now!</p>
                  <p className="cinema-bubble__follow">Chalo, ab tumse milne chalte hain! ❤️</p>
                </>
              )
            ) : null}
          </div>

          {stage === "scene3_question" && questionButtonsVisible ? (
            <div className="cinema-choice-row">
              <button
                type="button"
                className="cinema-3d-btn cinema-3d-btn--yes"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleChooseYes}
              >
                YES ❤️
              </button>
              <button
                type="button"
                className="cinema-3d-btn cinema-3d-btn--no"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleChooseNo}
              >
                NO 🙈
              </button>
            </div>
          ) : null}

          {stage === "scene3_yes_input" ? (
            <form className="cinema-guess-panel" onSubmit={handleSubmitYesAnswer}>
              <input
                type="text"
                value={yesAnswerInput}
                onChange={(e) => setYesAnswerInput(e.target.value)}
                placeholder="Type your answer..."
                aria-label="What do you think is inside my heart?"
                maxLength={80}
                autoFocus
              />
              <Button
                type="submit"
                className="cinema-guess-submit"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
              >
                <Send size={15} /> Submit
              </Button>
            </form>
          ) : null}

          {stage === "scene4_mind_question" && mindButtonsVisible ? (
            <div className="cinema-choice-row">
              <button
                type="button"
                className="cinema-3d-btn cinema-3d-btn--yes"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleMindChooseYes}
              >
                YES ❤️
              </button>
              <button
                type="button"
                className="cinema-3d-btn cinema-3d-btn--no"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleMindChooseNo}
              >
                NO 🙈
              </button>
            </div>
          ) : null}

          {stage === "scene4_mind_yes_input" ? (
            <form className="cinema-guess-panel" onSubmit={handleSubmitMindYesAnswer}>
              <input
                type="text"
                value={mindYesInput}
                onChange={(e) => setMindYesInput(e.target.value)}
                placeholder="Type your answer..."
                aria-label="What do you think is in my mind?"
                maxLength={80}
                autoFocus
              />
              <Button
                type="submit"
                className="cinema-guess-submit"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
              >
                <Send size={15} /> Submit
              </Button>
            </form>
          ) : null}
        </div>
      ) : null}

      {/* SECTION 6: MAGICAL 3D HEART CAPTIONS & CONTINUE BUTTON TOGETHER AFTER 5s DELAY */}
      {stage === "heart_reveal" && heartRevealReady ? (
        <div className="cinema-heart-overlay">
          <div className="cinema-heart-caption-box">
            <h2 className="cinema-heart-title">
              Somehow, every little piece of my heart looks a little like you.
            </h2>
            <p className="cinema-heart-subtitle">
              If my heart had a favorite place, it would always be you. ❤️
            </p>
            <div className="cinema-heart-actions">
              <p className="cinema-heart-hint">
                Drag gently to explore in 3D · Tap any photograph to view closer
              </p>
              <button
                type="button"
                className="cinema-continue-btn cinema-continue-btn--fade-in"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleContinueFromHeart}
              >
                CONTINUE ❤️
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* SECTION 8 (SCENE 5): BIRTHDAY MIND REVEAL STAGE (FADES IN TOGETHER 5s AFTER FULL REVEAL) */}
      {stage === "scene5_celebration" && celebrationReady ? (
        <div className="cinema-celebration-overlay">
          <div className="cinema-celebration-card">
            <span className="cinema-celebration-kicker">
              <Sparkles size={14} /> What&apos;s In My Mind Today
            </span>
            <h1 className="cinema-celebration-title">{birthdayRevealCopy.heading}</h1>
            <div className="cinema-celebration-lines">
              {birthdayRevealCopy.lines.map((line, i) => (
                <p key={i} className="cinema-celebration-subtitle">
                  {line}
                </p>
              ))}
            </div>
            <button
              type="button"
              className="cinema-continue-btn cinema-continue-btn--fade-in"
              onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
              onClick={handleContinueFromCelebration}
            >
              CONTINUE ❤️
            </button>
          </div>
        </div>
      ) : null}

      {/* SECTION 9 (SCENE 6 END TRANSITION OVERLAY) */}
      {(stage === "scene6_departure" || stage === "story_end") && endFadeOpacity > 0.01 ? (
        <div
          className={`cinema-ending-fade${stage === "story_end" ? " cinema-ending-fade--interactive" : ""}`}
          style={{ opacity: endFadeOpacity }}
          aria-live="polite"
        >
          {stage === "story_end" ? (
            <div className="cinema-ending-card">
              <Heart className="cinema-ending-card__heart" size={34} fill="currentColor" />
              <h2 className="cinema-ending-card__title">On my way to meet you, Yuku... ❤️</h2>
              <p className="cinema-ending-card__sub">Happy Birthday, My Princess.</p>
              <button
                type="button"
                className="cinema-replay-btn"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleReplayFromEnd}
              >
                <RotateCcw size={14} /> Watch Again
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Part 2 Lightbox Viewer (Intentionally omits photo count!) */}
      {activePhoto ? (
        <div
          className="heart-gallery"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo view: ${activePhoto.title}`}
          onClick={() => setGalleryIndex(null)}
        >
          <div className="heart-gallery__topbar" onClick={(e) => e.stopPropagation()}>
            <span className="heart-gallery__brand">
              <Sparkles size={14} />
              {isCenterActive ? "Inside My Heart" : "My Yuku"}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="heart-gallery__close"
              aria-label="Close photo"
              onClick={() => setGalleryIndex(null)}
            >
              <X size={20} />
            </Button>
          </div>

          <div className="heart-gallery__stage" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              className="heart-gallery__nav heart-gallery__nav--prev"
              aria-label="Previous photograph"
              onClick={() =>
                setGalleryIndex((c) =>
                  c === null ? null : (c - 1 + galleryPhotos.length) % galleryPhotos.length,
                )
              }
            >
              <ArrowLeft size={20} />
            </Button>

            <figure key={activePhoto.id} className="heart-gallery__figure">
              <div
                className={`heart-gallery__frame${isCenterActive ? " heart-gallery__frame--gold" : ""}`}
              >
                <img
                  src={activePhoto.src}
                  alt={`${activePhoto.title} — Yuku`}
                  className="heart-gallery__img"
                />
              </div>
              <figcaption className="heart-gallery__meta">
                <h3>{activePhoto.title}</h3>
                <p>{activePhoto.caption}</p>
              </figcaption>
            </figure>

            <Button
              variant="ghost"
              size="icon"
              className="heart-gallery__nav heart-gallery__nav--next"
              aria-label="Next photograph"
              onClick={() =>
                setGalleryIndex((c) => (c === null ? null : (c + 1) % galleryPhotos.length))
              }
            >
              <ArrowRight size={20} />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
