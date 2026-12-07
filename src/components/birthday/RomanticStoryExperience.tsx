import { ArrowLeft, ArrowRight, Check, Heart, RotateCcw, Send, Sparkles, X } from "lucide-react";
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
  meetingSceneCopy,
  mindSurpriseCopy,
  photo1,
  societyJourneyCopy,
  yukuDressOptions,
  type HeartPhoto,
  type YukuDressOptionId,
} from "@/lib/birthday-content";
import { CartoonVoiceController } from "@/lib/cartoon-voice";
import { StoryAudioEngine, type AudioMood } from "@/lib/story-audio";

import {
  createBicycleBoyRig,
  TANDEM_BIKE_BOY_SEAT_X,
  TANDEM_BIKE_STAND_BESIDE_X,
  TANDEM_BIKE_STAND_BESIDE_Z,
  TANDEM_BIKE_YUKU_SEAT_X,
  type BoyExpression,
  type BoyGestureHint,
  type BoyPoseMode,
} from "./story-3d/bicycle-boy";
import { createBirthdayCelebrationStage } from "./story-3d/birthday-celebration-stage";
import {
  DRESSING_DAIS_Y,
  createLuxuryDressingRoom,
  renderDressPreviewSnapshots,
} from "./story-3d/dressing-room";
import {
  createGardenWorld,
  groundHeightAt,
  MEETING_CLEARING_X,
  pathCenterZ,
} from "./story-3d/garden-world";
import {
  createLuxurySociety,
  DREAM_HOME_PARK_X,
  DREAM_HOME_X,
  FOUNTAIN_PLAZA_X,
  SOCIETY_GATE_X,
  societyRoadZ,
} from "./story-3d/luxury-society";
import { createMindPortal } from "./story-3d/mind-portal";
import { createPhotoHeartSculpture } from "./story-3d/photo-heart-sculpture";
import { createParticleGlowTexture } from "./story-3d/textures";
import { createYukuGirlRig, type YukuExpression, type YukuPoseMode } from "./story-3d/yuku-girl";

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
  | "scene7_meeting"
  | "scene8_ask_yuku"
  | "scene9_together_ride"
  | "scene10_society_ride"
  | "scene11_arrive_home"
  | "scene12_outfit_selection"
  | "story_end";

// Module-scope pre-allocated math scratch objects for zero-GC animation loop
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(0, 1.2, 0);
const _boyPos = new THREE.Vector3();
const _yukuPos = new THREE.Vector3();
const _bikePos = new THREE.Vector3();
const _boyFocus = new THREE.Vector3();
const _heroFlyTarget = new THREE.Vector3();
const _heartWorldPos = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();

const _fogGardenColor = new THREE.Color(0x6e4f63);
const _fogGoldenColor = new THREE.Color(0x8c5c56);
const _bgGardenColor = new THREE.Color(0x3a2a3f);
const _bgGoldenColor = new THREE.Color(0x56323f);
const _fogMindColor = new THREE.Color(0x281136);
const _bgMindColor = new THREE.Color(0x1b0927);
const _fogHeartColor = new THREE.Color(0x160814);
const _bgHeartColor = new THREE.Color(0x160814);
const _fogCelebrationColor = new THREE.Color(0x230b1a);
const _bgCelebrationColor = new THREE.Color(0x180713);
const _fogDressingColor = new THREE.Color(0x291022);
const _bgDressingColor = new THREE.Color(0x1e0b18);

const _hemiSkyGarden = new THREE.Color(0xffdae3);
const _hemiSkyGolden = new THREE.Color(0xffd7b8);
const _hemiSkyWelcome = new THREE.Color(0xebd2ff);
const _hemiSkyMind = new THREE.Color(0xd5b0ff);
const _hemiSkyDressing = new THREE.Color(0xffe7ef);
const _rimGardenColor = new THREE.Color(0xff9cc0);
const _rimGoldenColor = new THREE.Color(0xffb47a);
const _rimWelcomeColor = new THREE.Color(0xf6b9e8);
const _rimMindColor = new THREE.Color(0xf272ba);
const _rimDressingColor = new THREE.Color(0xffb2ce);
const _sunKeyGardenColor = new THREE.Color(0xffe1b8);
const _sunKeyGoldenColor = new THREE.Color(0xffcb88);

const PARKED_BIKE_X = -3.2;
const BOY_ENTER_X = -15.6;
const FLOWERS_SPOT_X = -9.8;
const MEETING_BIKE_STOP_X = 33.7;
const MEETING_BIKE_PARKED_X = 34.05;
const TOGETHER_RIDE_HANDOFF_X = 51.0;
const SOCIETY_RIDE_END_X = 109.8;
const MAX_ASK_NO_CLICKS = 6;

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
    case "scene7_meeting":
    case "scene8_ask_yuku":
    case "scene9_together_ride":
    case "scene10_society_ride":
    case "scene11_arrive_home":
      return "departure";
    case "scene12_outfit_selection":
    case "story_end":
      return "dressing_room";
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

  const [mindButtonsVisible, setMindButtonsVisible] = useState(false);
  const [mindYesInput, setMindYesInput] = useState("");
  const [isMindYukuGuess, setIsMindYukuGuess] = useState(true);
  const [mindNoStep, setMindNoStep] = useState<1 | 2>(1);

  const [departureSpeechStep, setDepartureSpeechStep] = useState<1 | 2>(1);
  const [meetingBubbleVisible, setMeetingBubbleVisible] = useState(false);
  const [meetingSpeechStep, setMeetingSpeechStep] = useState<1 | 2>(1);
  const [askButtonsVisible, setAskButtonsVisible] = useState(false);
  const [askNoCount, setAskNoCount] = useState(0);
  const [togetherBubbleVisible, setTogetherBubbleVisible] = useState(true);
  const [societyBubbleText, setSocietyBubbleText] = useState<string | null>(null);
  const [selectedDress, setSelectedDress] = useState<YukuDressOptionId | null>(null);
  const [dressSnapshots, setDressSnapshots] = useState<Partial<Record<YukuDressOptionId, string>>>(
    {},
  );
  const [lightWashOpacity, setLightWashOpacity] = useState(0);
  const [endFadeOpacity, setEndFadeOpacity] = useState(0);

  // Heart Reveal & Birthday Reveal strictly wait 5000ms after full 3D reveal finishes
  const [heartRevealComplete, setHeartRevealComplete] = useState(false);
  const [heartRevealReady, setHeartRevealReady] = useState(false);
  const [celebrationRevealComplete, setCelebrationRevealComplete] = useState(false);
  const [celebrationReady, setCelebrationReady] = useState(false);
  const [celebrationFinalReady, setCelebrationFinalReady] = useState(false);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [storyRunId, setStoryRunId] = useState(0);

  // Mutable ref bridge read inside the WebGL rAF loop
  const directorRef = useRef({
    stage: "welcome" as StoryStage,
    sceneElapsed: 0,
    totalElapsed: 0,
    walkCycle: 0,
    walkCycleYuku: 0,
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
    departureMeetingTriggered: false,
    scene7TriggeredAsk: false,
    askNoCount: 0,
    lastNoClickElapsed: -10,
    togetherBellPlayed: false,
    togetherHandoffTriggered: false,
    societyEndTriggered: false,
    arriveBellPlayed: false,
    arriveDoneTriggered: false,
    pendingYukuDress: null as YukuDressOptionId | null,
    lastDressChangeElapsed: -10,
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
      stage === "scene6_departure" ||
      stage === "scene7_meeting" ||
      stage === "scene8_ask_yuku" ||
      stage === "scene9_together_ride" ||
      stage === "scene10_society_ride" ||
      stage === "scene11_arrive_home";
    engine.setGardenAmbience(inGarden);
  }, [stage]);

  // Written Story Dialogue & Silent Character Expressions (Heart & Mind questions are completely silent; background music continues)
  useEffect(() => {
    const voice = voiceRef.current;
    if (!voice) return;

    if (stage === "scene3_question") {
      voice.stop();
      setQuestionStep(1);
      setQuestionButtonsVisible(false);
      const tStep2 = window.setTimeout(() => setQuestionStep(2), 1300);
      const tBtns = window.setTimeout(() => setQuestionButtonsVisible(true), 2950);
      return () => {
        window.clearTimeout(tStep2);
        window.clearTimeout(tBtns);
      };
    }

    if (stage === "scene3_yes_input") {
      voice.stop();
      return undefined;
    }

    if (stage === "scene3_yes_reply") {
      voice.stop();
      directorRef.current.replySpeechDone = false;
      const tDone = window.setTimeout(
        () => {
          directorRef.current.replySpeechDone = true;
        },
        isCorrectNameGuess ? 2800 : 2200,
      );
      return () => window.clearTimeout(tDone);
    }

    if (stage === "scene3_no_reply") {
      voice.stop();
      setNoSpeechStep(1);
      directorRef.current.replySpeechDone = false;
      const tStep2 = window.setTimeout(() => setNoSpeechStep(2), 1850);
      const tDone = window.setTimeout(() => {
        directorRef.current.replySpeechDone = true;
      }, 3600);
      return () => {
        window.clearTimeout(tStep2);
        window.clearTimeout(tDone);
      };
    }

    if (stage === "scene4_mind_question") {
      voice.stop();
      setMindButtonsVisible(false);
      const tBtns = window.setTimeout(() => setMindButtonsVisible(true), 1750);
      return () => window.clearTimeout(tBtns);
    }

    if (stage === "scene4_mind_yes_input") {
      voice.stop();
      return undefined;
    }

    if (stage === "scene4_mind_yes_reply") {
      voice.stop();
      directorRef.current.replySpeechDone = false;
      const tDone = window.setTimeout(() => {
        directorRef.current.replySpeechDone = true;
      }, 2200);
      return () => window.clearTimeout(tDone);
    }

    if (stage === "scene4_mind_no_reply") {
      voice.stop();
      setMindNoStep(1);
      directorRef.current.replySpeechDone = false;
      const tStep2 = window.setTimeout(() => setMindNoStep(2), 1450);
      const tDone = window.setTimeout(() => {
        directorRef.current.replySpeechDone = true;
      }, 2800);
      return () => {
        window.clearTimeout(tStep2);
        window.clearTimeout(tDone);
      };
    }

    if (stage === "scene6_departure") {
      voice.stop();
      setDepartureSpeechStep(1);
      const tStep2 = window.setTimeout(() => setDepartureSpeechStep(2), 1150);
      return () => window.clearTimeout(tStep2);
    }

    if (stage === "scene7_meeting") {
      voice.stop();
      setMeetingBubbleVisible(false);
      setMeetingSpeechStep(1);
      const tShow = window.setTimeout(() => setMeetingBubbleVisible(true), 3750);
      const tStep2 = window.setTimeout(() => setMeetingSpeechStep(2), 6850);
      return () => {
        window.clearTimeout(tShow);
        window.clearTimeout(tStep2);
      };
    }

    if (stage === "scene8_ask_yuku") {
      voice.stop();
      setAskButtonsVisible(false);
      setAskNoCount(0);
      const tBtns = window.setTimeout(() => setAskButtonsVisible(true), 950);
      return () => window.clearTimeout(tBtns);
    }

    if (stage === "scene9_together_ride") {
      voice.stop();
      setTogetherBubbleVisible(true);
      const tHide = window.setTimeout(() => setTogetherBubbleVisible(false), 3850);
      return () => window.clearTimeout(tHide);
    }

    if (stage === "scene10_society_ride") {
      voice.stop();
      setSocietyBubbleText(null);
      const t1 = window.setTimeout(
        () => setSocietyBubbleText(societyJourneyCopy.enteringSocietyLine),
        650,
      );
      const t2 = window.setTimeout(() => setSocietyBubbleText(null), 5400);
      const t3 = window.setTimeout(
        () => setSocietyBubbleText(societyJourneyCopy.fountainLine),
        12400,
      );
      const t4 = window.setTimeout(() => setSocietyBubbleText(null), 17400);
      const t5 = window.setTimeout(
        () => setSocietyBubbleText(societyJourneyCopy.arrivingHomeLine),
        20100,
      );
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
        window.clearTimeout(t4);
        window.clearTimeout(t5);
      };
    }

    if (stage === "scene11_arrive_home") {
      voice.stop();
      setSocietyBubbleText(null);
      const tShow = window.setTimeout(
        () => setSocietyBubbleText(societyJourneyCopy.arrivedDoorLine),
        4200,
      );
      return () => window.clearTimeout(tShow);
    }

    if (stage === "scene12_outfit_selection") {
      voice.stop();
      setSocietyBubbleText(null);
      return undefined;
    }

    voice.stop();
    return undefined;
  }, [stage, isCorrectNameGuess, isMindYukuGuess]);

  // Pre-render 3D dress mannequin preview cards smoothly when approaching the dressing room
  useEffect(() => {
    if (
      (stage !== "scene11_arrive_home" && stage !== "scene12_outfit_selection") ||
      webglUnavailable ||
      Object.keys(dressSnapshots).length >= 3
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      const snaps = renderDressPreviewSnapshots();
      if (Object.keys(snaps).length > 0) {
        setDressSnapshots(snaps);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [stage, webglUnavailable, dressSnapshots]);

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

  // Wait EXACTLY 5000ms AFTER full 3D Birthday Celebration reveal finishes before fading in birthday message
  useEffect(() => {
    if (stage !== "scene5_celebration" || !celebrationRevealComplete) {
      setCelebrationReady(false);
      return;
    }
    setCelebrationReady(false);
    const timer = window.setTimeout(() => setCelebrationReady(true), 5000);
    return () => window.clearTimeout(timer);
  }, [stage, celebrationRevealComplete]);

  // Wait ANOTHER 5000ms AFTER birthday message appears before showing "Chalo, ab tumse milne chalte hain! ❤️" and auto-advancing to bicycle departure
  useEffect(() => {
    if (stage !== "scene5_celebration" || !celebrationReady) {
      setCelebrationFinalReady(false);
      return;
    }
    setCelebrationFinalReady(false);
    let navTimer: number | undefined;
    const msgTimer = window.setTimeout(() => {
      setCelebrationFinalReady(true);
      audioEngineRef.current?.playHeartBloom();
      navTimer = window.setTimeout(() => {
        setStage("scene6_departure");
      }, 3400);
    }, 5000);
    return () => {
      window.clearTimeout(msgTimer);
      if (navTimer !== undefined) window.clearTimeout(navTimer);
    };
  }, [stage, celebrationReady]);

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
        setCelebrationFinalReady(false);
      }
      if (stage === "scene6_departure") {
        d.departureBellPlayed = false;
        d.departureMeetingTriggered = false;
        d.endFade = 0;
        setEndFadeOpacity(0);
      }
      if (stage === "scene7_meeting") {
        d.scene7TriggeredAsk = false;
      }
      if (stage === "scene8_ask_yuku") {
        d.askNoCount = 0;
        d.lastNoClickElapsed = -10;
      }
      if (stage === "scene9_together_ride") {
        d.togetherBellPlayed = false;
        d.togetherHandoffTriggered = false;
        d.endFade = 0;
        setEndFadeOpacity(0);
      }
      if (stage === "scene10_society_ride") {
        d.societyEndTriggered = false;
        d.endFade = 0;
        setEndFadeOpacity(0);
      }
      if (stage === "scene11_arrive_home") {
        d.arriveBellPlayed = false;
        d.arriveDoneTriggered = false;
        d.endFade = 0;
        setEndFadeOpacity(0);
      }
      if (stage === "scene12_outfit_selection") {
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

  const handleAskYukuYes = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(true);
    audioEngineRef.current?.playHeartBloom();
    setStage("scene9_together_ride");
  }, []);

  const handleAskYukuNo = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(false);
    const d = directorRef.current;
    d.askNoCount = Math.min(MAX_ASK_NO_CLICKS, d.askNoCount + 1);
    d.lastNoClickElapsed = d.totalElapsed;
    setAskNoCount((c) => Math.min(MAX_ASK_NO_CLICKS, c + 1));
  }, []);

  const handleSelectYukuDress = useCallback((dressId: YukuDressOptionId) => {
    audioEngineRef.current?.playClickSparkle(true);
    audioEngineRef.current?.playHeartBloom();
    setSelectedDress(dressId);
    const d = directorRef.current;
    d.pendingYukuDress = dressId;
    d.lastDressChangeElapsed = d.totalElapsed;
  }, []);

  const handleFinishWardrobe = useCallback(() => {
    audioEngineRef.current?.playCelebrationFanfare();
    setEndFadeOpacity(1);
    setStage("story_end");
  }, []);

  const handleBackToWardrobe = useCallback(() => {
    audioEngineRef.current?.playClickSparkle(true);
    setEndFadeOpacity(0);
    setStage("scene12_outfit_selection");
  }, []);

  const handleReplayFromEnd = useCallback(() => {
    voiceRef.current?.stop();
    audioEngineRef.current?.playClickSparkle(true);
    const d = directorRef.current;
    d.stage = "welcome";
    d.sceneElapsed = 0;
    d.walkCycle = 0;
    d.walkCycleYuku = 0;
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
    d.departureMeetingTriggered = false;
    d.scene7TriggeredAsk = false;
    d.askNoCount = 0;
    d.lastNoClickElapsed = -10;
    d.togetherBellPlayed = false;
    d.togetherHandoffTriggered = false;
    d.societyEndTriggered = false;
    d.arriveBellPlayed = false;
    d.arriveDoneTriggered = false;
    d.pendingYukuDress = null;
    d.lastDressChangeElapsed = -10;
    d.heartRevealStarted = false;
    d.orbitAutoFinished = false;
    d.resetRequested = true;
    setLightWashOpacity(0);
    setEndFadeOpacity(0);
    setHeartRevealComplete(false);
    setHeartRevealReady(false);
    setCelebrationRevealComplete(false);
    setCelebrationReady(false);
    setCelebrationFinalReady(false);
    setQuestionButtonsVisible(false);
    setMindButtonsVisible(false);
    setMeetingBubbleVisible(false);
    setMeetingSpeechStep(1);
    setAskButtonsVisible(false);
    setAskNoCount(0);
    setTogetherBubbleVisible(true);
    setSocietyBubbleText(null);
    setSelectedDress(null);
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

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 240);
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
    scene.add(sunKeyLight.target);

    const pinkRimLight = new THREE.DirectionalLight(0xff9cc0, 0.82);
    pinkRimLight.position.set(-9, 6, -9);
    scene.add(pinkRimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // 1. Countryside Garden World + Luxury Residential Society + Couple's Dream Home
    const gardenWorld = createGardenWorld(maxAnisotropy, isMobileViewport);
    scene.add(gardenWorld.group);

    const luxurySociety = createLuxurySociety(maxAnisotropy, isMobileViewport);
    luxurySociety.group.visible = false;
    scene.add(luxurySociety.group);

    // 1b. Luxury Couture 3D Dressing Room Stage
    const dressingRoom = createLuxuryDressingRoom(isMobileViewport);
    dressingRoom.group.visible = false;
    scene.add(dressingRoom.group);

    // 2. Semi-Realistic 3D Boy & Two-Person Tandem Bicycle + Yuku Character Rig
    const boyRig = createBicycleBoyRig(maxAnisotropy);
    scene.add(boyRig.root);

    const yukuRig = createYukuGirlRig(maxAnisotropy);
    yukuRig.root.visible = false;
    scene.add(yukuRig.root);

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

    const computeSocietyYaw = (x: number) => {
      const slopeDz = societyRoadZ(x + 0.25) - societyRoadZ(x);
      return -Math.atan2(slopeDz, 0.25);
    };

    const societyRoadHeightAt = (x: number, z: number) => {
      const societyBlend = THREE.MathUtils.smoothstep(x, 49.5, 52.5);
      return THREE.MathUtils.lerp(groundHeightAt(x, z), 0.044, societyBlend);
    };

    const faceYaw = (fromX: number, fromZ: number, toX: number, toZ: number) =>
      Math.atan2(-(toZ - fromZ), toX - fromX);

    let lastSocietyBikeX = TOGETHER_RIDE_HANDOFF_X;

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
        lastSocietyBikeX = TOGETHER_RIDE_HANDOFF_X;
        gardenWorld.group.visible = true;
        luxurySociety.group.visible = false;
        dressingRoom.group.visible = false;
        gardenWorld.setGoldenHour(0);
        boyRig.root.visible = true;
        boyRig.bicycleGroup.visible = true;
        boyRig.setOutfit("casual");
        yukuRig.root.visible = false;
        yukuRig.setDress("gardenPink", false);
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

      // Parked two-person tandem bicycle position beside shade tree at PARKED_BIKE_X
      const parkedBikeZ = pathCenterZ(PARKED_BIKE_X) - 0.55;
      const parkedBikeY = groundHeightAt(PARKED_BIKE_X, parkedBikeZ);
      const parkedBikeYaw = computePathYaw(PARKED_BIKE_X);

      // Stand-beside-bicycle world position
      const cosPB = Math.cos(parkedBikeYaw);
      const sinPB = Math.sin(parkedBikeYaw);
      const standBesideBikeX =
        PARKED_BIKE_X + TANDEM_BIKE_STAND_BESIDE_X * cosPB + TANDEM_BIKE_STAND_BESIDE_Z * sinPB;
      const standBesideBikeZ =
        parkedBikeZ - TANDEM_BIKE_STAND_BESIDE_X * sinPB + TANDEM_BIKE_STAND_BESIDE_Z * cosPB;
      const standBesideBikeY = groundHeightAt(standBesideBikeX, standBesideBikeZ);

      // Smoothly shift lighting tint for welcome vs twilight-mind vs golden-hour meeting vs morning garden
      const isWelcome = d.stage === "welcome";
      const isMindMood =
        d.stage === "scene4_mind_question" ||
        d.stage === "scene4_mind_yes_input" ||
        d.stage === "scene4_mind_yes_reply" ||
        d.stage === "scene4_mind_no_reply" ||
        d.stage === "scene4_mind_portal";
      const isDressingStage = d.stage === "scene12_outfit_selection" || d.stage === "story_end";
      const isGoldenMood =
        d.stage === "scene6_departure" ||
        d.stage === "scene7_meeting" ||
        d.stage === "scene8_ask_yuku" ||
        d.stage === "scene9_together_ride" ||
        d.stage === "scene10_society_ride" ||
        d.stage === "scene11_arrive_home";

      const showSociety =
        d.stage === "scene9_together_ride" ||
        d.stage === "scene10_society_ride" ||
        d.stage === "scene11_arrive_home";

      luxurySociety.group.visible = showSociety;
      dressingRoom.group.visible = isDressingStage;

      if (!isDressingStage) {
        boyRig.bicycleGroup.visible = true;
      }

      gardenWorld.setGoldenHour(isGoldenMood ? 1 : 0);
      yukuRig.root.visible = isGoldenMood || isDressingStage;

      hemiLight.color.lerp(
        isDressingStage
          ? _hemiSkyDressing
          : isMindMood
            ? _hemiSkyMind
            : isGoldenMood
              ? _hemiSkyGolden
              : isWelcome
                ? _hemiSkyWelcome
                : _hemiSkyGarden,
        1 - Math.exp(-3.5 * delta),
      );
      pinkRimLight.color.lerp(
        isDressingStage
          ? _rimDressingColor
          : isMindMood
            ? _rimMindColor
            : isGoldenMood
              ? _rimGoldenColor
              : isWelcome
                ? _rimWelcomeColor
                : _rimGardenColor,
        1 - Math.exp(-3.5 * delta),
      );
      sunKeyLight.color.lerp(
        isGoldenMood ? _sunKeyGoldenColor : _sunKeyGardenColor,
        1 - Math.exp(-3.5 * delta),
      );

      // Keep directional shadows centered near active scene X so long rides always cast crisp shadows
      if (isDressingStage) {
        sunKeyLight.position.set(1.8, 4.6, 3.8);
        sunKeyLight.target.position.set(0, 0.85, 0);
      } else {
        const shadowFocusX =
          d.stage === "scene7_meeting" || d.stage === "scene8_ask_yuku"
            ? 35
            : d.stage === "scene9_together_ride"
              ? 42
              : d.stage === "scene10_society_ride"
                ? lastSocietyBikeX
                : d.stage === "scene11_arrive_home"
                  ? DREAM_HOME_PARK_X + 3
                  : d.stage === "scene6_departure"
                    ? THREE.MathUtils.lerp(
                        0,
                        34,
                        THREE.MathUtils.clamp((d.sceneElapsed - 4.7) / 10.6, 0, 1),
                      )
                    : 0;
        sunKeyLight.position.set(shadowFocusX + 10, isGoldenMood ? 12.5 : 15, 9);
        sunKeyLight.target.position.set(shadowFocusX, 0, societyRoadZ(shadowFocusX));
      }
      sunKeyLight.target.updateMatrixWorld();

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
          headYawOffset: Math.sin(elapsed * 1.05) * 0.06,
          headPitchOffset: Math.sin(elapsed * 1.45) * 0.03,
          breezeStrength: 0.4,
          expression,
          heartPulseScale,
          talkingAmount: 0,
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
            d.sceneElapsed >= 2.6 && (d.replySpeechDone || d.sceneElapsed >= 5.6);
          if (d.sceneElapsed >= 1.9 && !d.mindBloomPlayed) {
            d.mindBloomPlayed = true;
            audioEngineRef.current?.playHeartBloom();
          }
          if (d.washIntensity !== 0) {
            d.washIntensity = 0;
            setLightWashOpacity(0);
          }
          if (canEnterPortal && !d.mindTriggeredTransition) {
            d.mindTriggeredTransition = true;
            d.stage = "scene4_mind_portal";
            d.sceneElapsed = 0;
            setStage("scene4_mind_portal");
          }
        }
      }
      // ===================================================================
      // SCENE 4B: BOY GESTURES TO HIS HEAD -> MIND PORTAL OPENS ABOVE HIM -> CAMERA ENTERS HIS MIND
      // ===================================================================
      else if (d.stage === "scene4_mind_portal") {
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        welcomeDecorGroup.visible = false;
        mindPortal.group.visible = true;
        controls.enabled = false;

        const se = d.sceneElapsed;
        const portalDuration = 5.6;
        const progress = THREE.MathUtils.clamp(se / portalDuration, 0, 1);

        const portalY = standBesideBikeY + 2.72;
        const portalZ = standBesideBikeZ - 0.15;
        mindPortal.group.position.set(standBesideBikeX, portalY, portalZ);
        mindPortal.update(elapsed, delta, progress);

        if (!d.portalStarted) {
          d.portalStarted = true;
        }

        const inOpeningPhase = progress < 0.44;
        if (inOpeningPhase) {
          gardenWorld.group.visible = true;
          boyRig.root.visible = true;

          fog.color.lerp(_fogMindColor, 1 - Math.exp(-3.0 * delta));
          fog.density = THREE.MathUtils.damp(fog.density, 0.025, 3.0, delta);
          scene.background = _bgMindColor;

          _bikePos.set(PARKED_BIKE_X, parkedBikeY, parkedBikeZ);
          _boyPos.set(standBesideBikeX, standBesideBikeY, standBesideBikeZ);

          boyRig.updateAnimation({
            elapsed,
            delta,
            bikePos: _bikePos,
            bikeYaw: parkedBikeYaw,
            boyPos: _boyPos,
            boyYaw: -Math.PI / 2,
            walkCycle: d.walkCycle,
            speed: 0,
            mode: "standing",
            mountT: 0,
            dismountT: 1,
            turnT: 1,
            breezeStrength: 0.4,
            expression: "excited",
            heartPulseScale: 0,
            talkingAmount: 0,
            gestureHint: "pointToHead",
          });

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

          const frameT = THREE.MathUtils.smoothstep(progress, 0, 0.22);
          const enterT = THREE.MathUtils.smoothstep(progress, 0.2, 0.44);

          const frameCamX = standBesideBikeX + 0.08;
          const frameCamY = THREE.MathUtils.lerp(
            standBesideBikeY + 1.46,
            standBesideBikeY + 1.98,
            frameT,
          );
          const frameCamZ = THREE.MathUtils.lerp(
            (standBesideBikeZ + 3.15) * mobileFactor,
            (standBesideBikeZ + 3.55) * mobileFactor,
            frameT,
          );
          const frameLookY = THREE.MathUtils.lerp(
            standBesideBikeY + 1.28,
            standBesideBikeY + 1.96,
            frameT,
          );

          _camTargetPos.set(
            THREE.MathUtils.lerp(frameCamX, standBesideBikeX, enterT),
            THREE.MathUtils.lerp(frameCamY, portalY, enterT),
            THREE.MathUtils.lerp(frameCamZ, portalZ - 0.35, enterT),
          );
          _camTargetLook.set(
            standBesideBikeX,
            THREE.MathUtils.lerp(frameLookY, portalY, enterT),
            THREE.MathUtils.lerp(standBesideBikeZ, portalZ - 8.5, enterT),
          );

          camera.position.lerp(_camTargetPos, 1 - Math.exp(-7.5 * delta));
          _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-8.0 * delta));
          camera.lookAt(_lookCurrent);
        } else {
          gardenWorld.group.visible = false;
          boyRig.root.visible = false;
          fog.color.copy(_fogMindColor);
          fog.density = 0.032;
          scene.background = _bgMindColor;

          // Smooth camera flight straight through the glowing inner-mind tunnel
          const flyEase = THREE.MathUtils.smoothstep(progress, 0.44, 0.98);
          const camZ = THREE.MathUtils.lerp(portalZ - 0.35, portalZ - 22.8, flyEase);
          const camX = standBesideBikeX + Math.sin(flyEase * Math.PI * 1.4) * 0.22;
          const camY = portalY + Math.cos(flyEase * Math.PI * 1.2) * 0.14;

          camera.position.set(camX, camY, camZ);
          _lookCurrent.set(
            standBesideBikeX + (camX - standBesideBikeX) * 0.4,
            portalY + (camY - portalY) * 0.4,
            camZ - 6.5,
          );
          camera.lookAt(_lookCurrent);

          // Subtle tunnel speed FOV expansion (45 -> 56 deg)
          const targetFov = THREE.MathUtils.lerp(45, 56, Math.sin(flyEase * Math.PI * 0.85));
          if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
          }

          // Bloom warm rose-gold near tunnel exit into celebration world
          if (progress >= 0.82) {
            const exitWash = THREE.MathUtils.smoothstep(progress, 0.82, 0.98);
            d.washIntensity = exitWash;
            setLightWashOpacity(exitWash);
          }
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
        const orbitAngle = Math.sin(se * 0.24) * 0.34;
        const dist =
          (isMobileViewport ? 12.1 : 8.75) - THREE.MathUtils.smoothstep(se, 0, 2.4) * 0.42;
        _camTargetPos.set(
          Math.sin(orbitAngle) * dist,
          (isMobileViewport ? 1.08 : 1.18) + Math.sin(se * 0.42) * 0.18,
          Math.cos(orbitAngle) * dist,
        );
        // Frame upper 70% around hero photo1 portrait, floral arch, cake & garden so bottom message never overlaps
        _camTargetLook.set(0.05, isMobileViewport ? -0.72 : -0.45, 0.1);

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-2.8 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.4 * delta));
        camera.lookAt(_lookCurrent);
      }
      // ===================================================================
      // SCENE 6: BOY WALKS TO TWO-PERSON BIKE & RIDES GOLDEN-HOUR PATH TO YUKU
      // ===================================================================
      else if (d.stage === "scene6_departure") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.lerp(_fogGoldenColor, 1 - Math.exp(-2.8 * delta));
        fog.density = 0.013;
        scene.background = _bgGoldenColor;

        const se = d.sceneElapsed;
        const speechEnd = 2.85;
        const gripEnd = 3.65;
        const mountEnd = 4.9;
        const rideEnd = 15.2;

        const rideT = THREE.MathUtils.clamp((se - mountEnd) / (rideEnd - mountEnd), 0, 1);
        const rideEase = rideT * rideT * (3 - 2 * rideT);

        const currentBikeX = THREE.MathUtils.lerp(PARKED_BIKE_X, MEETING_BIKE_STOP_X, rideEase);
        const bikeShiftZ = THREE.MathUtils.lerp(
          -0.55,
          -0.28,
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

        const [standX, standZ] = toWorld(TANDEM_BIKE_STAND_BESIDE_X, TANDEM_BIKE_STAND_BESIDE_Z);
        const [gripX, gripZ] = toWorld(0.02, 0.44);
        const [seatX, seatZ] = toWorld(TANDEM_BIKE_BOY_SEAT_X, 0);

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
            ? ((MEETING_BIKE_STOP_X - PARKED_BIKE_X) * 6 * rideT * (1 - rideT)) /
              (rideEnd - mountEnd)
            : 0;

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
          breezeStrength: 0.72 + Math.min(1, speed * 0.28),
          expression: "excited",
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint: se < speechEnd ? "yay" : "idle",
        });

        // Yuku waits sweetly in the sunlit floral clearing ahead at MEETING_CLEARING_X
        const yukuWaitX = MEETING_CLEARING_X;
        const yukuWaitZ = pathCenterZ(MEETING_CLEARING_X) + 0.36;
        const yukuWaitY = groundHeightAt(yukuWaitX, yukuWaitZ);
        _yukuPos.set(yukuWaitX, yukuWaitY, yukuWaitZ);
        const yukuApproachWave = rideT > 0.76 ? "waving" : "standing";
        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw: faceYaw(yukuWaitX, yukuWaitZ, currentBikeX, currentBikeZ),
          walkCycle: 0,
          speed: 0,
          mode: yukuApproachWave,
          mountT: 0,
          turnT: 1,
          breezeStrength: 0.55,
          expression: rideT > 0.76 ? "happy" : "smiling",
        });

        // Smooth camera tracking from beside bike -> side takeoff -> close-up smile -> wide golden clearing reveal
        if (se < speechEnd) {
          _camTargetPos.set(standX + 0.12, standBesideBikeY + 1.48, (standZ + 3.2) * mobileFactor);
          _camTargetLook.set(standX, standBesideBikeY + 1.24, standZ);
        } else if (se < mountEnd + 2.2) {
          _camTargetPos.set(
            currentBikeX + 1.15,
            currentBikeY + 1.65,
            (currentBikeZ + 4.45) * mobileFactor,
          );
          _camTargetLook.set(currentBikeX - 0.1, currentBikeY + 1.15, currentBikeZ);
        } else if (se < mountEnd + 5.0) {
          _camTargetPos.set(
            currentBikeX + 3.45 * mobileFactor,
            currentBikeY + 1.56,
            currentBikeZ + 1.5,
          );
          _camTargetLook.set(currentBikeX, currentBikeY + 1.26, currentBikeZ);
        } else {
          // Sweeping over-shoulder shot revealing the floral clearing & Yuku ahead!
          _camTargetPos.set(
            currentBikeX - 3.95 * mobileFactor,
            currentBikeY + 2.05,
            currentBikeZ + 1.55,
          );
          _camTargetLook.set(
            THREE.MathUtils.lerp(
              currentBikeX + 3.8,
              yukuWaitX,
              THREE.MathUtils.smoothstep(rideT, 0.55, 1),
            ),
            currentBikeY + 1.22,
            THREE.MathUtils.lerp(
              pathCenterZ(currentBikeX + 3.8),
              yukuWaitZ,
              THREE.MathUtils.smoothstep(rideT, 0.55, 1),
            ),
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
          focusX: currentBikeX,
        });

        if (se >= 15.45 && !d.departureMeetingTriggered) {
          d.departureMeetingTriggered = true;
          d.stage = "scene7_meeting";
          d.sceneElapsed = 0;
          setStage("scene7_meeting");
        }
      }
      // ===================================================================
      // SCENE 7: FIRST MEETING IN SUNLIT FLORAL CLEARING (SILENT DIALOGUES)
      // ===================================================================
      else if (d.stage === "scene7_meeting") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.copy(_fogGoldenColor);
        fog.density = 0.012;
        scene.background = _bgGoldenColor;

        const se = d.sceneElapsed;
        const stopEnd = 1.3;
        const dismountEnd = 2.45;
        const walkEnd = 4.05;

        const stopT = THREE.MathUtils.clamp(se / stopEnd, 0, 1);
        const stopEase = 1 - Math.pow(1 - stopT, 3);
        const currentBikeX = THREE.MathUtils.lerp(
          MEETING_BIKE_STOP_X,
          MEETING_BIKE_PARKED_X,
          stopEase,
        );
        const currentBikeZ = pathCenterZ(currentBikeX) - 0.34;
        const currentBikeY = groundHeightAt(currentBikeX, currentBikeZ);
        const bikeYaw = computePathYaw(currentBikeX);
        _bikePos.set(currentBikeX, currentBikeY, currentBikeZ);

        const cosY = Math.cos(bikeYaw);
        const sinY = Math.sin(bikeYaw);
        const toWorld = (lx: number, lz: number): [number, number] => [
          currentBikeX + lx * cosY + lz * sinY,
          currentBikeZ - lx * sinY + lz * cosY,
        ];

        const [seatX, seatZ] = toWorld(TANDEM_BIKE_BOY_SEAT_X, 0);
        const [besideX, besideZ] = toWorld(TANDEM_BIKE_STAND_BESIDE_X, TANDEM_BIKE_STAND_BESIDE_Z);

        const yukuX = MEETING_CLEARING_X;
        const yukuZ = pathCenterZ(MEETING_CLEARING_X) + 0.36;
        const yukuY = groundHeightAt(yukuX, yukuZ);
        _yukuPos.set(yukuX, yukuY, yukuZ);

        const meetBoyX = 35.14;
        const meetBoyZ = pathCenterZ(meetBoyX) + 0.28;

        let boyX = seatX;
        let boyZ = seatZ;
        let boyYaw = bikeYaw;
        let mode: BoyPoseMode = "riding";
        let dismountT = 0;
        let speed = 0;
        let expression: BoyExpression = "smiling";
        let gestureHint: BoyGestureHint = "idle";

        if (se < stopEnd) {
          mode = "riding";
          speed =
            ((MEETING_BIKE_PARKED_X - MEETING_BIKE_STOP_X) * 3 * (1 - stopT) * (1 - stopT)) /
            stopEnd;
        } else if (se < dismountEnd) {
          dismountT = THREE.MathUtils.clamp((se - stopEnd) / (dismountEnd - stopEnd), 0, 1);
          const dEase = THREE.MathUtils.smoothstep(dismountT, 0, 1);
          boyX = THREE.MathUtils.lerp(seatX, besideX, dEase);
          boyZ = THREE.MathUtils.lerp(seatZ, besideZ, dEase);
          boyYaw = THREE.MathUtils.lerp(bikeYaw, faceYaw(besideX, besideZ, yukuX, yukuZ), dEase);
          mode = "dismounting";
        } else if (se < walkEnd) {
          const wT = THREE.MathUtils.smoothstep(se, dismountEnd, walkEnd);
          boyX = THREE.MathUtils.lerp(besideX, meetBoyX, wT);
          boyZ = THREE.MathUtils.lerp(besideZ, meetBoyZ, wT);
          boyYaw = faceYaw(boyX, boyZ, yukuX, yukuZ);
          mode = "walking";
          speed = 1.6;
          d.walkCycle += delta * 7.6;
          expression = "happy";
        } else {
          boyX = meetBoyX;
          boyZ = meetBoyZ;
          boyYaw = faceYaw(meetBoyX, meetBoyZ, yukuX, yukuZ);
          mode = "standing";
          if (se < 7.0) {
            expression = "loving";
            gestureHint = "ask";
          } else {
            expression = "excited";
            gestureHint = "yay";
          }
        }

        _boyPos.set(boyX, groundHeightAt(boyX, boyZ), boyZ);

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw,
          boyPos: _boyPos,
          boyYaw,
          walkCycle: d.walkCycle,
          speed,
          mode,
          mountT: 0,
          dismountT,
          turnT: se >= walkEnd ? 1 : 0,
          headYawOffset: Math.sin(elapsed * 1.1) * 0.04,
          headPitchOffset: se >= walkEnd ? 0.02 : 0,
          breezeStrength: 0.55,
          expression,
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint,
        });

        const yukuWavePhase = se < 3.4;
        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw: faceYaw(yukuX, yukuZ, boyX, boyZ),
          walkCycle: 0,
          speed: 0,
          mode: yukuWavePhase ? "waving" : "standing",
          mountT: 0,
          turnT: 1,
          headYawOffset: Math.cos(elapsed * 1.05) * 0.04,
          breezeStrength: 0.55,
          expression: se < 4.5 ? "happy" : se < 7.0 ? "loving" : "excited",
        });

        const midX = (boyX + yukuX) * 0.5;
        const midZ = (boyZ + yukuZ) * 0.5;
        const closeT = THREE.MathUtils.smoothstep(se, 3.6, 8.2);
        _camTargetPos.set(
          THREE.MathUtils.lerp(35.3, midX + 0.1, closeT),
          THREE.MathUtils.lerp(1.95, yukuY + 1.48, closeT),
          (midZ + THREE.MathUtils.lerp(4.75, 3.25, closeT)) * mobileFactor,
        );
        _camTargetLook.set(THREE.MathUtils.lerp(35.35, midX, closeT), yukuY + 1.24, midZ);

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.4 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.8 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(midX, yukuY + 1.25, midZ);
        _heroFlyTarget.set(
          midX + Math.cos(elapsed * 1.6) * 0.65,
          yukuY + 1.85 + Math.sin(elapsed * 2.2) * 0.18,
          midZ + 0.45,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
          focusX: midX,
        });

        if (se >= 10.6 && !d.scene7TriggeredAsk) {
          d.scene7TriggeredAsk = true;
          d.stage = "scene8_ask_yuku";
          d.sceneElapsed = 0;
          setStage("scene8_ask_yuku");
        }
      }
      // ===================================================================
      // SCENE 8: BOY EXTENDS HAND & ASKS YUKU ("Will you come with me? ❤️")
      // ===================================================================
      else if (d.stage === "scene8_ask_yuku") {
        gardenWorld.group.visible = true;
        boyRig.root.visible = true;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.copy(_fogGoldenColor);
        fog.density = 0.012;
        scene.background = _bgGoldenColor;

        const currentBikeX = MEETING_BIKE_PARKED_X;
        const currentBikeZ = pathCenterZ(currentBikeX) - 0.34;
        const currentBikeY = groundHeightAt(currentBikeX, currentBikeZ);
        const bikeYaw = computePathYaw(currentBikeX);
        _bikePos.set(currentBikeX, currentBikeY, currentBikeZ);

        const boyX = 35.14;
        const boyZ = pathCenterZ(boyX) + 0.28;
        const boyY = groundHeightAt(boyX, boyZ);
        _boyPos.set(boyX, boyY, boyZ);

        const yukuX = MEETING_CLEARING_X;
        const yukuZ = pathCenterZ(MEETING_CLEARING_X) + 0.36;
        const yukuY = groundHeightAt(yukuX, yukuZ);
        _yukuPos.set(yukuX, yukuY, yukuZ);

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw,
          boyPos: _boyPos,
          boyYaw: faceYaw(boyX, boyZ, yukuX, yukuZ),
          walkCycle: d.walkCycle,
          speed: 0,
          mode: "standing",
          mountT: 0,
          dismountT: 1,
          turnT: 1,
          headYawOffset: Math.sin(elapsed * 0.95) * 0.04,
          breezeStrength: 0.52,
          expression: "loving",
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint: "extendHand",
        });

        const isShyReact = elapsed - d.lastNoClickElapsed < 2.1;
        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw: faceYaw(yukuX, yukuZ, boyX, boyZ),
          walkCycle: 0,
          speed: 0,
          mode: isShyReact ? "shy" : "standing",
          mountT: 0,
          turnT: 1,
          headYawOffset: Math.cos(elapsed * 1.1) * 0.04,
          breezeStrength: 0.52,
          expression: isShyReact ? "shy" : "loving",
        });

        const midX = (boyX + yukuX) * 0.5;
        const midZ = (boyZ + yukuZ) * 0.5;
        _camTargetPos.set(midX + 0.06, yukuY + 1.46, (midZ + 3.05) * mobileFactor);
        _camTargetLook.set(midX, yukuY + 1.24, midZ);
        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.8 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.2 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(midX, yukuY + 1.25, midZ);
        _heroFlyTarget.set(
          midX + Math.sin(elapsed * 1.5) * 0.5,
          yukuY + 1.82 + Math.cos(elapsed * 2.1) * 0.16,
          midZ + 0.4,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
          focusX: midX,
        });
      }
      // ===================================================================
      // SCENE 9: YUKU TAKES HIS HAND -> BOTH BOARD TWO-PERSON BIKE -> CRUISE TOWARD SOCIETY
      // ===================================================================
      else if (d.stage === "scene9_together_ride") {
        gardenWorld.group.visible = true;
        luxurySociety.group.visible = true;
        dressingRoom.group.visible = false;
        boyRig.root.visible = true;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.copy(_fogGoldenColor);
        fog.density = 0.011;
        scene.background = _bgGoldenColor;

        const se = d.sceneElapsed;
        const takeHandEnd = 1.35;
        const walkBackEnd = 2.95;
        const mountEnd = 4.4;
        const rideDuration = 8.6;
        const rideEnd = mountEnd + rideDuration;

        // Smooth acceleration from zero at u=0 to steady society cruising speed at u=1
        const u = THREE.MathUtils.clamp((se - mountEnd) / rideDuration, 0, 1);
        const ramp = 0.35;
        const rawProgress = u <= ramp ? (u * u) / (2 * ramp) : 0.5 * ramp + (u - ramp);
        const maxProgress = 1 - 0.5 * ramp; // 0.825
        const rideEase = rawProgress / maxProgress;
        const dEaseDu = (u <= ramp ? u / ramp : 1) / maxProgress;

        const currentBikeX = THREE.MathUtils.lerp(
          MEETING_BIKE_PARKED_X,
          TOGETHER_RIDE_HANDOFF_X,
          rideEase,
        );
        const bikeShiftZ = THREE.MathUtils.lerp(-0.34, 0, THREE.MathUtils.smoothstep(u, 0, 0.16));
        const currentBikeZ = pathCenterZ(currentBikeX) + bikeShiftZ;
        const currentBikeY = societyRoadHeightAt(currentBikeX, currentBikeZ);
        const bikeYaw = computePathYaw(currentBikeX);
        _bikePos.set(currentBikeX, currentBikeY, currentBikeZ);

        const cosY = Math.cos(bikeYaw);
        const sinY = Math.sin(bikeYaw);
        const toWorld = (lx: number, lz: number): [number, number] => [
          currentBikeX + lx * cosY + lz * sinY,
          currentBikeZ - lx * sinY + lz * cosY,
        ];

        const [boySeatX, boySeatZ] = toWorld(TANDEM_BIKE_BOY_SEAT_X, 0);
        const [yukuSeatX, yukuSeatZ] = toWorld(TANDEM_BIKE_YUKU_SEAT_X, 0);
        const [boyBoardX, boyBoardZ] = toWorld(
          TANDEM_BIKE_STAND_BESIDE_X,
          TANDEM_BIKE_STAND_BESIDE_Z,
        );
        const [yukuBoardX, yukuBoardZ] = toWorld(TANDEM_BIKE_YUKU_SEAT_X + 0.06, 0.56);

        const startBoyX = 35.14;
        const startBoyZ = pathCenterZ(startBoyX) + 0.28;
        const startYukuX = MEETING_CLEARING_X;
        const startYukuZ = pathCenterZ(MEETING_CLEARING_X) + 0.36;

        let boyX = startBoyX;
        let boyZ = startBoyZ;
        let boyYaw = faceYaw(startBoyX, startBoyZ, startYukuX, startYukuZ);
        let boyMode: BoyPoseMode = "standing";
        let boyMountT = 0;

        let yukuX = startYukuX;
        let yukuZ = startYukuZ;
        let yukuYaw = faceYaw(startYukuX, startYukuZ, startBoyX, startBoyZ);
        let yukuMode: YukuPoseMode = "takingHand";
        let yukuMountT = 0;

        if (se < takeHandEnd) {
          boyMode = "standing";
          yukuMode = "takingHand";
        } else if (se < walkBackEnd) {
          const wT = THREE.MathUtils.smoothstep(se, takeHandEnd, walkBackEnd);
          boyX = THREE.MathUtils.lerp(startBoyX, boyBoardX, wT);
          boyZ = THREE.MathUtils.lerp(startBoyZ, boyBoardZ, wT);
          boyYaw = faceYaw(startBoyX, startBoyZ, boyBoardX, boyBoardZ);
          boyMode = "walking";
          d.walkCycle += delta * 7.4;

          yukuX = THREE.MathUtils.lerp(startYukuX, yukuBoardX, wT);
          yukuZ = THREE.MathUtils.lerp(startYukuZ, yukuBoardZ, wT);
          yukuYaw = faceYaw(startYukuX, startYukuZ, yukuBoardX, yukuBoardZ);
          yukuMode = "walking";
          d.walkCycleYuku += delta * 7.4;
        } else if (se < mountEnd) {
          const mT = THREE.MathUtils.clamp((se - walkBackEnd) / (mountEnd - walkBackEnd), 0, 1);
          const mEase = THREE.MathUtils.smoothstep(mT, 0, 1);
          boyMountT = mT;
          yukuMountT = mT;

          boyX = THREE.MathUtils.lerp(boyBoardX, boySeatX, mEase);
          boyZ = THREE.MathUtils.lerp(boyBoardZ, boySeatZ, mEase);
          boyYaw = THREE.MathUtils.lerp(
            faceYaw(startBoyX, startBoyZ, boyBoardX, boyBoardZ),
            bikeYaw,
            mEase,
          );
          boyMode = "mounting";

          yukuX = THREE.MathUtils.lerp(yukuBoardX, yukuSeatX, mEase);
          yukuZ = THREE.MathUtils.lerp(yukuBoardZ, yukuSeatZ, mEase);
          yukuYaw = THREE.MathUtils.lerp(
            faceYaw(startYukuX, startYukuZ, yukuBoardX, yukuBoardZ),
            bikeYaw,
            mEase,
          );
          yukuMode = "mounting";

          if (!d.togetherBellPlayed && mT > 0.4) {
            d.togetherBellPlayed = true;
            audioEngineRef.current?.playBikeBell();
          }
        } else {
          boyX = boySeatX;
          boyZ = boySeatZ;
          boyYaw = bikeYaw;
          boyMode = "riding";

          yukuX = yukuSeatX;
          yukuZ = yukuSeatZ;
          yukuYaw = bikeYaw;
          yukuMode = "ridingPassenger";
        }

        _boyPos.set(boyX, societyRoadHeightAt(boyX, boyZ), boyZ);
        _yukuPos.set(yukuX, societyRoadHeightAt(yukuX, yukuZ), yukuZ);

        const rideSpeed =
          se >= mountEnd
            ? ((TOGETHER_RIDE_HANDOFF_X - MEETING_BIKE_PARKED_X) * dEaseDu) / rideDuration
            : 0;
        const crankEstimate = se >= mountEnd ? -rideEase * 22 : 0;

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw,
          boyPos: _boyPos,
          boyYaw,
          walkCycle: d.walkCycle,
          speed:
            se >= mountEnd
              ? Math.max(0, rideSpeed)
              : se >= takeHandEnd && se < walkBackEnd
                ? 1.45
                : 0,
          mode: boyMode,
          mountT: boyMountT,
          dismountT: 0,
          turnT: se < takeHandEnd ? 1 : 0,
          breezeStrength: 0.72 + Math.min(1, rideSpeed * 0.28),
          expression: "loving",
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint: se < takeHandEnd ? "extendHand" : "idle",
        });

        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw,
          walkCycle: d.walkCycleYuku,
          speed:
            se >= mountEnd
              ? Math.max(0, rideSpeed)
              : se >= takeHandEnd && se < walkBackEnd
                ? 1.45
                : 0,
          mode: yukuMode,
          mountT: yukuMountT,
          turnT: se < takeHandEnd ? 1 : 0,
          headYawOffset: se >= mountEnd ? Math.sin(elapsed * 0.9) * 0.08 : 0,
          breezeStrength: 0.78 + Math.min(1, rideSpeed * 0.32),
          expression: se < takeHandEnd ? "excited" : "loving",
          crankRot: crankEstimate,
        });

        // Smooth camera tracking bridging straight into Society Gatehouse ahead
        if (se < mountEnd) {
          _camTargetPos.set(
            currentBikeX + 0.65,
            currentBikeY + 1.72,
            (currentBikeZ + 4.65) * mobileFactor,
          );
          _camTargetLook.set(currentBikeX + 0.15, currentBikeY + 1.18, currentBikeZ);
        } else if (se < mountEnd + 4.2) {
          _camTargetPos.set(
            currentBikeX - 0.15,
            currentBikeY + 1.56,
            (currentBikeZ + 4.35) * mobileFactor,
          );
          _camTargetLook.set(currentBikeX - 0.25, currentBikeY + 1.16, currentBikeZ);
        } else {
          _camTargetPos.set(
            currentBikeX + 3.85 * mobileFactor,
            currentBikeY + 1.88,
            currentBikeZ + 2.25,
          );
          _camTargetLook.set(currentBikeX - 0.15, currentBikeY + 1.24, currentBikeZ);
        }

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.6 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-4.0 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(currentBikeX, currentBikeY + 1.15, currentBikeZ);
        _heroFlyTarget.set(
          currentBikeX + 1.45,
          currentBikeY + 1.72 + Math.sin(elapsed * 3.8) * 0.25,
          currentBikeZ + 1.05,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
          focusX: currentBikeX,
        });
        luxurySociety.update(elapsed, delta);

        if (se >= rideEnd && !d.togetherHandoffTriggered) {
          d.togetherHandoffTriggered = true;
          d.stage = "scene10_society_ride";
          d.sceneElapsed = 0;
          setStage("scene10_society_ride");
        }
      }
      // ===================================================================
      // SCENE 10: LUXURY RESIDENTIAL SOCIETY RIDE (3 DISTINCT HOUSES + FOUNTAIN + DREAM HOME APPROACH)
      // ===================================================================
      else if (d.stage === "scene10_society_ride") {
        gardenWorld.group.visible = true;
        luxurySociety.group.visible = true;
        dressingRoom.group.visible = false;
        boyRig.root.visible = true;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.copy(_fogGoldenColor);
        fog.density = 0.0082;
        scene.background = _bgGoldenColor;

        const se = d.sceneElapsed;
        const totalSocietyDuration = 24.5;
        const u = THREE.MathUtils.clamp(se / totalSocietyDuration, 0, 1);

        // Smooth handoff at u=0 (speed ~ 2.4 m/s) tapering smoothly near Dream Home courtyard at u=1
        const decelStart = 0.82;
        const rawP =
          u <= decelStart
            ? u
            : decelStart +
              (u - decelStart) -
              ((u - decelStart) * (u - decelStart)) / (2 * (1 - decelStart));
        const maxP = decelStart + 0.5 * (1 - decelStart); // 0.91
        const rideEase = rawP / maxP;
        const dEaseDu = (u <= decelStart ? 1 : 1 - (u - decelStart) / (1 - decelStart)) / maxP;

        const currentBikeX = THREE.MathUtils.lerp(
          TOGETHER_RIDE_HANDOFF_X,
          SOCIETY_RIDE_END_X,
          rideEase,
        );
        lastSocietyBikeX = currentBikeX;
        const currentBikeZ = societyRoadZ(currentBikeX);
        const currentBikeY = societyRoadHeightAt(currentBikeX, currentBikeZ);
        const bikeYaw = computeSocietyYaw(currentBikeX);
        _bikePos.set(currentBikeX, currentBikeY, currentBikeZ);

        const cosY = Math.cos(bikeYaw);
        const sinY = Math.sin(bikeYaw);
        const [boySeatX, boySeatZ] = [
          currentBikeX + TANDEM_BIKE_BOY_SEAT_X * cosY,
          currentBikeZ - TANDEM_BIKE_BOY_SEAT_X * sinY,
        ];
        const [yukuSeatX, yukuSeatZ] = [
          currentBikeX + TANDEM_BIKE_YUKU_SEAT_X * cosY,
          currentBikeZ - TANDEM_BIKE_YUKU_SEAT_X * sinY,
        ];

        _boyPos.set(boySeatX, currentBikeY, boySeatZ);
        _yukuPos.set(yukuSeatX, currentBikeY, yukuSeatZ);

        const rideSpeed =
          ((SOCIETY_RIDE_END_X - TOGETHER_RIDE_HANDOFF_X) * dEaseDu) / totalSocietyDuration;
        const crankEstimate = -rideEase * 72;

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw,
          boyPos: _boyPos,
          boyYaw: bikeYaw,
          walkCycle: d.walkCycle,
          speed: Math.max(0.2, rideSpeed),
          mode: "riding",
          mountT: 1,
          dismountT: 0,
          turnT: 0,
          headYawOffset: Math.sin(elapsed * 0.85) * 0.12,
          breezeStrength: 0.95,
          expression: "happy",
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint: "idle",
        });

        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw: bikeYaw,
          walkCycle: d.walkCycleYuku,
          speed: Math.max(0.2, rideSpeed),
          mode: "ridingPassenger",
          mountT: 1,
          turnT: 0,
          headYawOffset: Math.cos(elapsed * 0.95) * 0.16,
          breezeStrength: 1.05,
          expression: "excited",
          crankRot: crankEstimate,
        });

        // Cinematic Camera Tour Framing Gate -> House 1 (Modern Villa) -> House 2 (Royal Mansion) -> Fountain -> House 3 (Designer) -> Couple's Dream Home
        if (se < 4.4) {
          // Passing through Grand Society Entrance Gate
          _camTargetPos.set(
            currentBikeX + 4.35 * mobileFactor,
            currentBikeY + 2.1,
            currentBikeZ + 2.4,
          );
          _camTargetLook.set(
            Math.max(SOCIETY_GATE_X - 0.5, currentBikeX - 0.3),
            currentBikeY + 1.5,
            currentBikeZ,
          );
        } else if (se < 10.4) {
          // Framing House 1: Modern Luxury Architectural Villa & Infinity Pool
          _camTargetPos.set(
            currentBikeX + 0.5,
            currentBikeY + 2.15,
            currentBikeZ + 6.4 * mobileFactor,
          );
          _camTargetLook.set(currentBikeX + 1.1, currentBikeY + 2.1, currentBikeZ - 4.2);
        } else if (se < 13.8) {
          // Sweeping to frame House 2: Royal Heritage Mansion across the boulevard
          _camTargetPos.set(
            currentBikeX - 1.2,
            currentBikeY + 2.35,
            currentBikeZ - 5.9 * mobileFactor,
          );
          _camTargetLook.set(currentBikeX + 1.8, currentBikeY + 2.3, currentBikeZ + 4.8);
        } else if (se < 17.2) {
          // Sweeping across Central Tiered Marble Water Fountain Plaza
          _camTargetPos.set(
            currentBikeX + 2.6,
            currentBikeY + 2.25,
            currentBikeZ + 5.2 * mobileFactor,
          );
          _camTargetLook.set(
            THREE.MathUtils.lerp(currentBikeX, FOUNTAIN_PLAZA_X, 0.55),
            currentBikeY + 1.65,
            -3.0,
          );
        } else if (se < 20.6) {
          // Framing House 3: Contemporary Designer Cedar-Slate Residence & Pergola
          _camTargetPos.set(
            currentBikeX + 1.6,
            currentBikeY + 2.15,
            currentBikeZ + 6.0 * mobileFactor,
          );
          _camTargetLook.set(currentBikeX + 1.4, currentBikeY + 2.2, currentBikeZ - 4.4);
        } else {
          // Over-shoulder grand reveal down the boulevard toward Their Unique Dream Home!
          _camTargetPos.set(
            currentBikeX - 4.45 * mobileFactor,
            currentBikeY + 2.38,
            currentBikeZ + 1.45,
          );
          _camTargetLook.set(DREAM_HOME_X - 2.5, 2.5, societyRoadZ(DREAM_HOME_PARK_X));
        }

        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.1 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.4 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(currentBikeX, currentBikeY + 1.15, currentBikeZ);
        _heroFlyTarget.set(
          currentBikeX + 1.5,
          currentBikeY + 1.72 + Math.sin(elapsed * 3.6) * 0.22,
          currentBikeZ + 1.05,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
          focusX: currentBikeX,
        });
        luxurySociety.update(elapsed, delta);

        if (se >= totalSocietyDuration && !d.societyEndTriggered) {
          d.societyEndTriggered = true;
          d.stage = "scene11_arrive_home";
          d.sceneElapsed = 0;
          setStage("scene11_arrive_home");
        }
      }
      // ===================================================================
      // SCENE 11: ARRIVE AT UNIQUE DREAM HOUSE -> STOP -> BOTH DISMOUNT -> WALK TO ENTRANCE
      // ===================================================================
      else if (d.stage === "scene11_arrive_home") {
        gardenWorld.group.visible = true;
        luxurySociety.group.visible = true;
        dressingRoom.group.visible = false;
        boyRig.root.visible = true;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        fog.color.copy(_fogGoldenColor);
        fog.density = 0.008;
        scene.background = _bgGoldenColor;

        const se = d.sceneElapsed;
        const parkEnd = 1.6;
        const dismountEnd = 3.2;
        const walkDoorEnd = 5.4;
        const endTransition = 7.9;

        const parkT = THREE.MathUtils.clamp(se / parkEnd, 0, 1);
        const parkEase = 1 - Math.pow(1 - parkT, 3);
        const currentBikeX = THREE.MathUtils.lerp(SOCIETY_RIDE_END_X, DREAM_HOME_PARK_X, parkEase);
        const courtyardZ = societyRoadZ(DREAM_HOME_PARK_X);
        const currentBikeZ = THREE.MathUtils.lerp(
          societyRoadZ(SOCIETY_RIDE_END_X),
          courtyardZ - 0.55,
          parkEase,
        );
        const currentBikeY = 0.066;
        const bikeYaw = 0; // Bike parked straight along courtyard facing Dream House (+X)
        _bikePos.set(currentBikeX, currentBikeY, currentBikeZ);

        const [boySeatX, boySeatZ] = [currentBikeX + TANDEM_BIKE_BOY_SEAT_X, currentBikeZ];
        const [yukuSeatX, yukuSeatZ] = [currentBikeX + TANDEM_BIKE_YUKU_SEAT_X, currentBikeZ];
        const [boyStandX, boyStandZ] = [currentBikeX + 0.15, currentBikeZ + 0.62];
        const [yukuStandX, yukuStandZ] = [currentBikeX - 0.55, currentBikeZ + 0.62];

        const doorBoyX = DREAM_HOME_X - 5.1;
        const doorBoyZ = courtyardZ - 0.36;
        const doorYukuX = DREAM_HOME_X - 5.2;
        const doorYukuZ = courtyardZ + 0.36;

        let boyX = boySeatX;
        let boyZ = boySeatZ;
        let boyYaw = bikeYaw;
        let boyMode: BoyPoseMode = "riding";
        let boyDismountT = 0;

        let yukuX = yukuSeatX;
        let yukuZ = yukuSeatZ;
        let yukuYaw = bikeYaw;
        let yukuMode: YukuPoseMode = "ridingPassenger";
        let yukuDismountT = 0;

        let bikeSpeed = 0;

        if (se < parkEnd) {
          bikeSpeed =
            ((DREAM_HOME_PARK_X - SOCIETY_RIDE_END_X) * 3 * (1 - parkT) * (1 - parkT)) / parkEnd;
          if (!d.arriveBellPlayed && parkT > 0.72) {
            d.arriveBellPlayed = true;
            audioEngineRef.current?.playBikeBell();
          }
        } else if (se < dismountEnd) {
          const dtProg = THREE.MathUtils.clamp((se - parkEnd) / (dismountEnd - parkEnd), 0, 1);
          const dEase = THREE.MathUtils.smoothstep(dtProg, 0, 1);
          boyDismountT = dtProg;
          yukuDismountT = dtProg;
          boyMode = "dismounting";
          yukuMode = "dismounting";

          boyX = THREE.MathUtils.lerp(boySeatX, boyStandX, dEase);
          boyZ = THREE.MathUtils.lerp(boySeatZ, boyStandZ, dEase);
          boyYaw = THREE.MathUtils.lerp(bikeYaw, 0.25, dEase);

          yukuX = THREE.MathUtils.lerp(yukuSeatX, yukuStandX, dEase);
          yukuZ = THREE.MathUtils.lerp(yukuSeatZ, yukuStandZ, dEase);
          yukuYaw = THREE.MathUtils.lerp(bikeYaw, 0.15, dEase);
        } else if (se < walkDoorEnd) {
          const wT = THREE.MathUtils.smoothstep(se, dismountEnd, walkDoorEnd);
          boyX = THREE.MathUtils.lerp(boyStandX, doorBoyX, wT);
          boyZ = THREE.MathUtils.lerp(boyStandZ, doorBoyZ, wT);
          boyYaw = faceYaw(boyStandX, boyStandZ, doorBoyX, doorBoyZ);
          boyMode = "walking";
          d.walkCycle += delta * 7.2;

          yukuX = THREE.MathUtils.lerp(yukuStandX, doorYukuX, wT);
          yukuZ = THREE.MathUtils.lerp(yukuStandZ, doorYukuZ, wT);
          yukuYaw = faceYaw(yukuStandX, yukuStandZ, doorYukuX, doorYukuZ);
          yukuMode = "walking";
          d.walkCycleYuku += delta * 7.2;
        } else {
          boyX = doorBoyX;
          boyZ = doorBoyZ;
          boyYaw = faceYaw(doorBoyX, doorBoyZ, doorYukuX + 0.6, doorYukuZ);
          boyMode = "standing";

          yukuX = doorYukuX;
          yukuZ = doorYukuZ;
          yukuYaw = faceYaw(doorYukuX, doorYukuZ, doorBoyX + 0.6, doorBoyZ);
          yukuMode = se < walkDoorEnd + 1.1 ? "waving" : "standing";
        }

        _boyPos.set(boyX, currentBikeY, boyZ);
        _yukuPos.set(yukuX, currentBikeY, yukuZ);

        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw,
          boyPos: _boyPos,
          boyYaw,
          walkCycle: d.walkCycle,
          speed:
            se < parkEnd
              ? Math.max(0, bikeSpeed)
              : se >= dismountEnd && se < walkDoorEnd
                ? 1.45
                : 0,
          mode: boyMode,
          mountT: 0,
          dismountT: boyDismountT,
          turnT: se >= walkDoorEnd ? 1 : 0,
          breezeStrength: 0.45,
          expression: se >= walkDoorEnd ? "excited" : "loving",
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint: se >= walkDoorEnd ? "yay" : "idle",
        });

        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw,
          walkCycle: d.walkCycleYuku,
          speed:
            se < parkEnd
              ? Math.max(0, bikeSpeed)
              : se >= dismountEnd && se < walkDoorEnd
                ? 1.45
                : 0,
          mode: yukuMode,
          mountT: 0,
          dismountT: yukuDismountT,
          turnT: se >= walkDoorEnd ? 1 : 0,
          breezeStrength: 0.48,
          expression: se >= walkDoorEnd ? "excited" : "happy",
        });

        // Cinematic framing showcasing Couple + Parked Bike + Full Unique Dream House
        _camTargetPos.set(
          THREE.MathUtils.lerp(106.8, 110.2, THREE.MathUtils.smoothstep(se, 0, 5.5)),
          2.25,
          courtyardZ + 5.2 * mobileFactor,
        );
        _camTargetLook.set(DREAM_HOME_X - 3.6, 2.35, courtyardZ);
        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.0 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.4 * delta));
        camera.lookAt(_lookCurrent);

        _boyFocus.set(boyX, 1.3, boyZ);
        _heroFlyTarget.set(
          (boyX + yukuX) * 0.5 + 0.6,
          2.1 + Math.sin(elapsed * 2.4) * 0.2,
          (boyZ + yukuZ) * 0.5 + 0.4,
        );
        gardenWorld.update(elapsed, delta, {
          butterflyFocus: _boyFocus,
          heroButterflyTarget: _heroFlyTarget,
          focusX: DREAM_HOME_PARK_X,
        });
        luxurySociety.update(elapsed, delta);

        // Warm pink-gold light wash before entering the Luxury 3D Dressing Room
        if (se >= 7.0) {
          const wash = THREE.MathUtils.smoothstep(se, 7.0, endTransition);
          d.washIntensity = wash;
          setLightWashOpacity(wash);
        }

        if (se >= endTransition && !d.arriveDoneTriggered) {
          d.arriveDoneTriggered = true;
          d.stage = "scene12_outfit_selection";
          d.sceneElapsed = 0;
          setStage("scene12_outfit_selection");
        }
      }
      // ===================================================================
      // SCENE 12: LUXURY 3D DRESSING ROOM (YUKU IN CENTER + BOY IN BLACK SUIT)
      // ===================================================================
      else if (d.stage === "scene12_outfit_selection" || d.stage === "story_end") {
        gardenWorld.group.visible = false;
        luxurySociety.group.visible = false;
        dressingRoom.group.visible = true;
        boyRig.root.visible = true;
        boyRig.bicycleGroup.visible = false;
        yukuRig.root.visible = true;
        heartStageGroup.visible = false;
        celebrationStage.group.visible = false;
        mindPortal.group.visible = false;
        welcomeDecorGroup.visible = false;
        controls.enabled = false;

        // Automatically dress Boy in his sharp formal black suit (NO outfit selector for Boy!)
        boyRig.setOutfit("blackSuit");

        if (d.pendingYukuDress) {
          yukuRig.setDress(d.pendingYukuDress, true);
          d.pendingYukuDress = null;
        }

        if (d.washIntensity > 0.005) {
          d.washIntensity = Math.max(0, d.washIntensity - delta * 1.35);
          setLightWashOpacity(d.washIntensity);
        } else if (d.washIntensity !== 0) {
          d.washIntensity = 0;
          setLightWashOpacity(0);
        }

        fog.color.copy(_fogDressingColor);
        fog.density = 0.042;
        scene.background = _bgDressingColor;

        // Yuku stands front-and-center on the illuminated champagne-gold dais facing camera
        _yukuPos.set(0, DRESSING_DAIS_Y, 0.25);
        const recentDressChange = elapsed - d.lastDressChangeElapsed < 1.6;
        yukuRig.updateAnimation({
          elapsed,
          delta,
          yukuPos: _yukuPos,
          yukuYaw: -Math.PI / 2,
          walkCycle: 0,
          speed: 0,
          mode: recentDressChange ? "waving" : "standing",
          mountT: 0,
          turnT: 1,
          headYawOffset: Math.sin(elapsed * 0.9) * 0.06,
          breezeStrength: 0.25,
          expression: recentDressChange ? "excited" : "loving",
        });

        // Boy in Black Suit stands admiringly beside & slightly behind Yuku
        _boyPos.set(1.12, 0, -0.32);
        _bikePos.set(1.12, 0, -0.32);
        boyRig.updateAnimation({
          elapsed,
          delta,
          bikePos: _bikePos,
          bikeYaw: 0,
          boyPos: _boyPos,
          boyYaw: faceYaw(1.12, -0.32, 0.22, 0.72),
          walkCycle: 0,
          speed: 0,
          mode: "standing",
          mountT: 0,
          dismountT: 1,
          turnT: 1,
          headYawOffset: Math.sin(elapsed * 0.75) * 0.05,
          breezeStrength: 0.18,
          expression: recentDressChange ? "excited" : "loving",
          heartPulseScale: 0,
          talkingAmount: 0,
          gestureHint: recentDressChange ? "yay" : "idle",
        });

        dressingRoom.update(elapsed, delta);

        // Soft gentle couture showcase drift framing Yuku cleanly above the bottom wardrobe cards
        const driftX = Math.sin(elapsed * 0.35) * 0.14;
        _camTargetPos.set(
          0.12 + driftX,
          isMobileViewport ? 1.44 : 1.38,
          isMobileViewport ? 5.25 : 4.25,
        );
        _camTargetLook.set(0.08, isMobileViewport ? 0.78 : 0.86, 0.05);
        camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.4 * delta));
        _lookCurrent.lerp(_camTargetLook, 1 - Math.exp(-3.8 * delta));
        camera.lookAt(_lookCurrent);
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
      luxurySociety.dispose();
      dressingRoom.dispose();
      boyRig.dispose();
      yukuRig.dispose();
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

      {/* SILENT ANIMATED DIALOGUE HUD (Scenes 3, 4, 6, 7, 8, 9, 10 & 11) */}
      {stage === "scene3_question" ||
      stage === "scene3_yes_input" ||
      stage === "scene3_yes_reply" ||
      stage === "scene3_no_reply" ||
      stage === "scene4_mind_question" ||
      stage === "scene4_mind_yes_input" ||
      stage === "scene4_mind_yes_reply" ||
      stage === "scene4_mind_no_reply" ||
      stage === "scene6_departure" ||
      (stage === "scene7_meeting" && meetingBubbleVisible) ||
      stage === "scene8_ask_yuku" ||
      (stage === "scene9_together_ride" && togetherBubbleVisible) ||
      ((stage === "scene10_society_ride" || stage === "scene11_arrive_home") &&
        societyBubbleText !== null) ? (
        <div className="cinema-story-hud">
          <div className="cinema-bubble" role="status" aria-live="polite">
            {stage === "scene3_question" ? (
              <>
                <p key="s3q-lead" className="cinema-bubble__lead">
                  Hey Yuku...
                </p>
                {questionStep === 2 ? (
                  <p key="s3q-follow" className="cinema-bubble__follow">
                    Do you know what&apos;s inside my heart? ❤️
                  </p>
                ) : null}
              </>
            ) : null}

            {stage === "scene3_yes_input" ? (
              <p key="s3yi-lead" className="cinema-bubble__lead">
                Oh really? Then tell me... what do you think is inside my heart?
              </p>
            ) : null}

            {stage === "scene3_yes_reply" ? (
              isCorrectNameGuess ? (
                <>
                  <p key="s3yr-ok-lead" className="cinema-bubble__lead">
                    WOOOOW! You know me so well!
                  </p>
                  <p key="s3yr-ok-follow" className="cinema-bubble__follow">
                    You&apos;re absolutely right! Who else could possibly be inside my heart, if not
                    you? ❤️
                  </p>
                </>
              ) : (
                <p key="s3yr-alt-lead" className="cinema-bubble__lead">
                  Aww, sweet guess! Come closer and see who&apos;s actually in my heart... ❤️
                </p>
              )
            ) : null}

            {stage === "scene3_no_reply" ? (
              noSpeechStep === 1 ? (
                <p key="s3nr-1" className="cinema-bubble__lead">
                  Haha! No worries! It&apos;s okay... let me show you!
                </p>
              ) : (
                <p key="s3nr-2" className="cinema-bubble__lead">
                  Look! There&apos;s something very special in here! ❤️
                </p>
              )
            ) : null}

            {stage === "scene4_mind_question" ? (
              <p key="s4q-lead" className="cinema-bubble__lead">
                {mindSurpriseCopy.question}
              </p>
            ) : null}

            {stage === "scene4_mind_yes_input" ? (
              <p key="s4yi-lead" className="cinema-bubble__lead">
                {mindSurpriseCopy.yesPrompt}
              </p>
            ) : null}

            {stage === "scene4_mind_yes_reply" ? (
              isMindYukuGuess ? (
                <>
                  <p key="s4yr-ok-lead" className="cinema-bubble__lead">
                    {mindSurpriseCopy.yesCorrectTitle}
                  </p>
                  <p key="s4yr-ok-follow" className="cinema-bubble__follow">
                    {mindSurpriseCopy.yesCorrectLine1}
                  </p>
                </>
              ) : (
                <>
                  <p key="s4yr-alt-lead" className="cinema-bubble__lead">
                    {mindSurpriseCopy.yesOtherLine1}
                  </p>
                  <p key="s4yr-alt-follow" className="cinema-bubble__follow">
                    {mindSurpriseCopy.yesOtherLine2}
                  </p>
                </>
              )
            ) : null}

            {stage === "scene4_mind_no_reply" ? (
              mindNoStep === 1 ? (
                <p key="s4nr-1" className="cinema-bubble__lead">
                  {mindSurpriseCopy.noLine1}
                </p>
              ) : (
                <>
                  <p key="s4nr-1b" className="cinema-bubble__lead">
                    {mindSurpriseCopy.noLine1}
                  </p>
                  <p key="s4nr-2" className="cinema-bubble__follow">
                    {mindSurpriseCopy.noLine2}
                  </p>
                </>
              )
            ) : null}

            {stage === "scene6_departure" ? (
              departureSpeechStep === 1 ? (
                <p key="s6-1" className="cinema-bubble__lead">
                  Well... enough surprises for now!
                </p>
              ) : (
                <>
                  <p key="s6-1b" className="cinema-bubble__lead">
                    Well... enough surprises for now!
                  </p>
                  <p key="s6-2" className="cinema-bubble__follow">
                    {birthdayRevealCopy.finalLine}
                  </p>
                </>
              )
            ) : null}

            {stage === "scene7_meeting" && meetingBubbleVisible ? (
              meetingSpeechStep === 1 ? (
                <p key="s7-1" className="cinema-bubble__lead">
                  {meetingSceneCopy.foundLine}
                </p>
              ) : (
                <p key="s7-2" className="cinema-bubble__lead">
                  {meetingSceneCopy.celebrateLine}
                </p>
              )
            ) : null}

            {stage === "scene8_ask_yuku" ? (
              <p key="s8-ask" className="cinema-bubble__lead">
                {meetingSceneCopy.comeWithMeQuestion}
              </p>
            ) : null}

            {stage === "scene9_together_ride" && togetherBubbleVisible ? (
              <p key="s9-go" className="cinema-bubble__lead">
                {meetingSceneCopy.togetherRideLine}
              </p>
            ) : null}

            {(stage === "scene10_society_ride" || stage === "scene11_arrive_home") &&
            societyBubbleText ? (
              <p key={societyBubbleText} className="cinema-bubble__lead">
                {societyBubbleText}
              </p>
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

          {stage === "scene8_ask_yuku" && askButtonsVisible ? (
            <div className="cinema-choice-row cinema-choice-row--proposal">
              <button
                type="button"
                className={`cinema-3d-btn cinema-3d-btn--yes proposal-yes-btn proposal-yes-btn--step-${askNoCount}`}
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleAskYukuYes}
              >
                YES ❤️
              </button>
              <button
                type="button"
                className={`cinema-3d-btn cinema-3d-btn--no proposal-no-btn proposal-no-btn--step-${askNoCount}`}
                disabled={askNoCount >= MAX_ASK_NO_CLICKS}
                tabIndex={askNoCount >= MAX_ASK_NO_CLICKS ? -1 : 0}
                aria-hidden={askNoCount >= MAX_ASK_NO_CLICKS}
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleAskYukuNo}
              >
                NO 🙈
              </button>
            </div>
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

      {/* SECTION 8 (SCENE 5): BIRTHDAY MIND REVEAL STAGE (5s DELAY -> MESSAGE -> 5s DELAY -> FINAL LINE -> AUTO DEPARTURE) */}
      {stage === "scene5_celebration" && celebrationReady ? (
        <div className="cinema-celebration-overlay">
          <div className="cinema-celebration-card">
            <span className="cinema-celebration-kicker">Inside My Mind · For You</span>
            <h1 className="cinema-celebration-title">{birthdayRevealCopy.heading}</h1>
            <div className="cinema-celebration-lines">
              {birthdayRevealCopy.lines.map((line, i) => (
                <p
                  key={i}
                  className="cinema-celebration-subtitle"
                  style={{ animationDelay: `${0.18 * (i + 1)}s` }}
                >
                  {line}
                </p>
              ))}
            </div>
            {celebrationFinalReady ? (
              <p className="cinema-celebration-final-line">{birthdayRevealCopy.finalLine}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* SCENE 12: LUXURY 3D BIRTHDAY WARDROBE (YUKU ONLY - BOY IS FIXED IN BLACK SUIT) */}
      {stage === "scene12_outfit_selection" ? (
        <div className="wardrobe-hud">
          <div className="wardrobe-header">
            <h2 className="wardrobe-title">{societyJourneyCopy.wardrobeTitle}</h2>
            <p className="wardrobe-subtitle">{societyJourneyCopy.wardrobeSubtitle}</p>
          </div>

          <div className="wardrobe-dock">
            <div
              className="wardrobe-cards"
              role="radiogroup"
              aria-label="Choose Yuku's Birthday Dress"
            >
              {yukuDressOptions.map((option) => {
                const isSelected = selectedDress === option.id;
                const snapshot = dressSnapshots[option.id];
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`wardrobe-card wardrobe-card--${option.id}${isSelected ? " wardrobe-card--selected" : ""}`}
                    onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                    onClick={() => handleSelectYukuDress(option.id)}
                  >
                    <div className="wardrobe-card__preview">
                      {snapshot ? (
                        <img
                          src={snapshot}
                          alt={`${option.name} 3D Preview`}
                          className="wardrobe-card__img"
                        />
                      ) : (
                        <span
                          className={`wardrobe-card__swatch wardrobe-card__swatch--${option.id}`}
                          aria-hidden="true"
                        />
                      )}
                      {isSelected ? (
                        <span className="wardrobe-card__check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      ) : null}
                    </div>
                    <div className="wardrobe-card__info">
                      <span className="wardrobe-card__color">{option.colorLabel}</span>
                      <span className="wardrobe-card__name">{option.name}</span>
                      <span className="wardrobe-card__note">{option.silhouetteNote}</span>
                      <span className="wardrobe-card__cta">
                        {isSelected ? "Wearing Now ✓" : "Select Dress"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedDress ? (
              <div className="wardrobe-complete-wrap">
                <button
                  type="button"
                  className="wardrobe-complete-btn"
                  onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                  onClick={handleFinishWardrobe}
                >
                  Ready For Birthday Night ❤️
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* FINAL CELEBRATORY ENDING OVERLAY */}
      {stage === "story_end" ? (
        <div
          className="cinema-ending-fade cinema-ending-fade--interactive"
          style={{ opacity: endFadeOpacity || 1 }}
          aria-live="polite"
        >
          <div className="cinema-ending-card">
            <Heart className="cinema-ending-card__heart" size={34} fill="currentColor" />
            <h2 className="cinema-ending-card__title">Together with you, Yuku... ❤️</h2>
            <p className="cinema-ending-card__sub">Happy Birthday, My Princess.</p>
            <div className="cinema-ending-actions">
              <button
                type="button"
                className="cinema-replay-btn"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleBackToWardrobe}
              >
                <Sparkles size={14} /> Change Dress
              </button>
              <button
                type="button"
                className="cinema-replay-btn"
                onMouseEnter={() => audioEngineRef.current?.playHoverChime()}
                onClick={handleReplayFromEnd}
              >
                <RotateCcw size={14} /> Watch Again
              </button>
            </div>
          </div>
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
