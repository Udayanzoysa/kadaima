const coverDirectory = "/media/tourist-guide-practice/v1";
const touristGuideCourseId = "6e135de0-7919-4cdc-b071-9df2745d02a0";

const quizCoverFiles = new Map<string, string>([
  ["b3ca5de9-3beb-4e41-be3e-d29a353edd4a", "1-1-history-anuradhapura-polonnaruwa.webp"],
  ["4a162ec3-59d2-4d06-a494-e082328a6d1f", "1-2-tourism-industry-hospitality.webp"],
  ["bd2a494a-e02b-49a9-afec-e17875b1e8ed", "1-3-geography-climate-festivals.webp"],
  ["019d6c61-aa8b-4ff6-bead-3fb8d2064431", "1-4-guide-etiquette-communication.webp"],
  ["04d450ff-6b98-478f-ab5c-3fd4cefb4b26", "2-1-kandyan-colonial-history.webp"],
  ["68ca3711-b76c-46e4-8281-d7b748ad7fc0", "2-2-wildlife-culture-ecotourism.webp"],
  ["e29d0f81-e582-42f0-b77c-d1a2d919ac4d", "2-3-guide-leadership-safety.webp"],
  ["45737db9-7fae-43ae-b08a-2d1c197ccb27", "2-4-tour-commentary-itinerary.webp"],
  ["1bf19fc3-549a-4379-9bce-44be458b4918", "2-5-chauffeur-guide-road-safety.webp"],
  ["ada470d9-7309-4944-8608-63ab3008981b", "3-1-unesco-modern-history.webp"],
  ["c7ab2964-fa6a-4442-9592-7cde349a1229", "3-2-advanced-guiding-budgeting-ethics.webp"],
]);

export function getTouristGuideQuizCover(quizId: string): string | null {
  const filename = quizCoverFiles.get(quizId);
  return filename ? `${coverDirectory}/${filename}` : null;
}

export function getTouristGuideCourseCover(courseId: string): string | null {
  return courseId === touristGuideCourseId
    ? `${coverDirectory}/course-cover-sri-lanka-tourist-guide-practice.webp`
    : null;
}
