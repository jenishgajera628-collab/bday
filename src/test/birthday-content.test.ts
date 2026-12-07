import { describe, expect, it } from "vitest";

import {
  birthdayRevealCopy,
  centerHeartPortrait,
  galleryMemories,
  getBirthdayUnlockTimestamp,
  getCountdownParts,
  heartCollagePhotos,
  heroMemory,
  isCutuBirthdayAnswer,
  isYukuHeartAnswer,
  meetingSceneCopy,
  mindSurpriseCopy,
  photo1,
  roseGardenCompliments,
  societyJourneyCopy,
  storyTimeline,
  tenThingsToAdore,
  thingsToAdore,
  userPortrait,
  welcomePageCopy,
  yukuDressOptions,
} from "@/lib/birthday-content";

describe("birthday keepsake content", () => {
  it("includes at least eight editable gallery memories", () => {
    expect(galleryMemories.length).toBeGreaterThanOrEqual(8);
  });

  it("preserves the original first photo as photo1 and exports exact story copy", () => {
    expect(heroMemory.image).toBe("/assets/aistudio/image_242ec018.png");
    expect(photo1).toBe("/assets/aistudio/image_242ec018.png");
    expect(userPortrait.src).toBe(
      "/assets/aistudio/WhatsApp_Image_2026-12-04_at_6.59.41_PM_3838bc3c.jpeg",
    );
    expect(welcomePageCopy.title).toBe("A Little Surprise For You ❤️");
    expect(welcomePageCopy.subtitle).toBe("Are you ready for something special?");
    expect(welcomePageCopy.ctaLabel).toBe("LET'S BEGIN ❤️");
    expect(mindSurpriseCopy.question).toBe("Do you know what's in my mind today? ❤️");
    expect(mindSurpriseCopy.yesPrompt).toBe(
      "Oh really? 🤭 Then tell me... what do you think is in my mind?",
    );
    expect(mindSurpriseCopy.yesCorrectTitle).toBe("WOOOOW! You guessed it! ❤️");
    expect(mindSurpriseCopy.yesCorrectLine1).toBe("Yes! You are absolutely right!");
    expect(mindSurpriseCopy.yesOtherLine1).toBe("Haha! You're wrong! 😂");
    expect(mindSurpriseCopy.yesOtherLine2).toBe(
      "But no worries... let me show you what's in my mind!",
    );
    expect(mindSurpriseCopy.noLine1).toBe("Haha! No worries! 🤭");
    expect(mindSurpriseCopy.noLine2).toBe("Let me show you what's in my mind today! ❤️");
    expect(birthdayRevealCopy.heading).toBe("TODAY IS MY CUTU'S BIRTHDAY! ❤️");
    expect(birthdayRevealCopy.lines).toHaveLength(3);
    expect(birthdayRevealCopy.finalLine).toBe("Chalo, ab tumse milne chalte hain! ❤️");
    expect(meetingSceneCopy.foundLine).toBe("Finally... I found you! ❤️");
    expect(meetingSceneCopy.celebrateLine).toBe(
      "Chalo, mere saath... aaj tumhara birthday celebrate karte hain! 🎂",
    );
    expect(meetingSceneCopy.comeWithMeQuestion).toBe("Will you come with me? ❤️");
    expect(meetingSceneCopy.togetherRideLine).toBe(
      "Yay! Let's go celebrate your birthday together! ❤️",
    );
    expect(societyJourneyCopy.enteringSocietyLine).toContain("neighborhood");
    expect(societyJourneyCopy.fountainLine).toContain("movie");
    expect(societyJourneyCopy.arrivingHomeLine).toContain("dream home");
    expect(societyJourneyCopy.arrivedDoorLine).toContain("birthday celebration");
    expect(societyJourneyCopy.wardrobeTitle).toBe("Yuku's Birthday Wardrobe");
    expect(societyJourneyCopy.wardrobeSubtitle.length).toBeGreaterThan(10);
  });

  it("defines three distinct birthday dress options (yellow, red, blue) for Yuku", () => {
    expect(yukuDressOptions).toHaveLength(3);
    const ids = yukuDressOptions.map((option) => option.id);
    expect(ids).toEqual(["yellow", "red", "blue"]);
    const names = new Set(yukuDressOptions.map((option) => option.name));
    expect(names.size).toBe(3);
    const silhouettes = new Set(yukuDressOptions.map((option) => option.silhouetteNote));
    expect(silhouettes.size).toBe(3);
    for (const option of yukuDressOptions) {
      expect(option.colorLabel.length).toBeGreaterThan(2);
      expect(option.silhouetteNote.length).toBeGreaterThan(10);
      expect(option.accentHex).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it("validates Yuku/Yukti answers flexibly regardless of case, spaces, or punctuation", () => {
    expect(isYukuHeartAnswer("Yuku")).toBe(true);
    expect(isYukuHeartAnswer("YUKU!")).toBe(true);
    expect(isYukuHeartAnswer("  yukti ❤️ ")).toBe(true);
    expect(isYukuHeartAnswer("Y U K T I .")).toBe(true);
    expect(isYukuHeartAnswer("chocolate")).toBe(false);

    expect(isCutuBirthdayAnswer("Today is my Cutu's birthday!")).toBe(true);
    expect(isCutuBirthdayAnswer("today is my cutus birthday")).toBe(true);
    expect(isCutuBirthdayAnswer("  It's my Cutu's birthday!!  ")).toBe(true);
    expect(isCutuBirthdayAnswer("monday")).toBe(false);
  });

  it("uses 30 distinct Yuku heart collage photos including the new uploads and keeps center portrait separate", () => {
    expect(heartCollagePhotos.length).toBe(30);
    const uniqueSrcs = new Set(heartCollagePhotos.map((photo) => photo.src));
    expect(uniqueSrcs.size).toBe(heartCollagePhotos.length);
    expect(uniqueSrcs.has(centerHeartPortrait.src)).toBe(false);
    expect(centerHeartPortrait.src).toBe(
      "/assets/aistudio/WhatsApp_Image_2026-11-27_at_10.41.11_AM_9325cd95.jpeg",
    );
    expect(
      uniqueSrcs.has("/assets/aistudio/WhatsApp_Image_2026-11-27_at_10.55.19_AM_818f3898.jpeg"),
    ).toBe(true);
    expect(
      uniqueSrcs.has("/assets/aistudio/WhatsApp_Reel_2026-11-27_at_10.55.15_AM_14613ff4.jpeg"),
    ).toBe(true);
    for (const photo of heartCollagePhotos) {
      expect(photo.src).toMatch(/^\/assets\/aistudio\/WhatsApp_(Image|Reel)_2026-11-27_/);
    }
  });

  it("includes all seven requested story chapters", () => {
    expect(storyTimeline).toHaveLength(7);
  });

  it("includes the eight requested things to adore", () => {
    expect(thingsToAdore).toHaveLength(8);
  });

  it("includes 10 floating heart compliments and 10 rose garden compliments for Part 3", () => {
    expect(tenThingsToAdore).toHaveLength(10);
    expect(roseGardenCompliments.length).toBeGreaterThanOrEqual(10);
  });

  it("stays locked until 12:00 AM on January 6, 2027 and unlocks at midnight", () => {
    const unlockAt = getBirthdayUnlockTimestamp();
    const justBeforeMidnight = new Date(2027, 0, 5, 23, 59, 59, 0).getTime();
    const atMidnight = new Date(2027, 0, 6, 0, 0, 0, 0).getTime();

    const lockedParts = getCountdownParts(unlockAt, justBeforeMidnight);
    expect(lockedParts.totalMs).toBe(1000);
    expect(lockedParts.days).toBe(0);
    expect(lockedParts.hours).toBe(0);
    expect(lockedParts.minutes).toBe(0);
    expect(lockedParts.seconds).toBe(1);

    const unlockedParts = getCountdownParts(unlockAt, atMidnight);
    expect(unlockedParts.totalMs).toBe(0);
  });
});
