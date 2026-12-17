// One entry per kind of content an admin manages. Forms hold text; toForm and
// fromForm convert to and from what the API expects.

export const lines = (text) =>
  text.split("\n").map((line) => line.trim()).filter(Boolean);

const commaList = (text) => text.split(",").map((item) => item.trim()).filter(Boolean);

const topicsToText = (topics = []) =>
  topics
    .map((topic) => (topic.languages.length ? `${topic.name}: ${topic.languages.join(", ")}` : topic.name))
    .join("\n");

const textToTopics = (text) =>
  lines(text).map((line) => {
    const [name, ...languages] = line.split(":");
    return { name: name.trim(), languages: commaList(languages.join(":")) };
  });

// Most fields are plain text; `convert` lists the ones that are not.
function section({ fields, convert = {}, ...rest }) {
  return {
    ...rest,
    fields,
    toForm: (item) => ({
      ...(item ? { id: item.id } : {}),
      active: item ? item.active : true,
      ...Object.fromEntries(
        fields.map(({ key, initial = "" }) => {
          if (!item) return [key, initial];
          if (convert[key]) return [key, convert[key].toText(item[key])];
          return [key, Array.isArray(item[key]) ? item[key] : String(item[key] ?? "")];
        }),
      ),
    }),
    fromForm: (draft) => ({
      active: draft.active,
      ...Object.fromEntries(
        fields.map(({ key }) => [key, convert[key] ? convert[key].fromText(draft[key]) : draft[key]]),
      ),
    }),
  };
}

const topics = { toText: topicsToText, fromText: textToTopics };
const commas = { toText: (list = []) => list.join(", "), fromText: commaList };
export const lineList = { toText: (list = []) => list.join("\n"), fromText: lines };

const topicHint = "One topic per line. Add languages after a colon: DSA: Java, C++, Python";

export const ADMIN_SECTIONS = [
  section({
    name: "roles",
    label: "Roles",
    title: (item) => item.title,
    subtitle: (item) => item.description,
    fields: [
      { key: "title", label: "Title" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "icon", label: "Icon", type: "select", options: ["Code2", "Monitor", "Brain", "Database", "Bot"], initial: "Code2" },
      { key: "beginner_topics", label: "Beginner topics", type: "textarea", rows: 6, required: false, hint: topicHint },
      { key: "individual_topics", label: "Individual topics", type: "textarea", rows: 8, hint: topicHint },
    ],
    convert: { beginner_topics: topics, individual_topics: topics },
  }),
  section({
    name: "questions",
    label: "Question bank",
    title: (item) => item.question,
    subtitle: (item) => `${item.role} · ${item.category}`,
    fields: [
      { key: "role", label: "Role", type: "select" },
      { key: "category", label: "Category" },
      { key: "question", label: "Question", type: "textarea", rows: 2 },
      { key: "reference_answer", label: "Model answer", type: "textarea" },
      { key: "key_points", label: "Key points (one per line)", type: "textarea" },
    ],
    convert: { key_points: lineList },
  }),
  section({
    name: "problems",
    label: "Coding problems",
    title: (item) => item.title,
    subtitle: (item) => `${item.difficulty} · ${item.topics.join(", ")}`,
    fields: [
      { key: "title", label: "Title" },
      { key: "difficulty", label: "Difficulty", type: "select", options: ["easy", "medium", "hard"] },
      { key: "topics", label: "Topics (one per line)", type: "textarea", rows: 3 },
      { key: "statement", label: "Statement and constraints", type: "textarea", rows: 6 },
      { key: "input_format", label: "Input format", type: "textarea", rows: 2 },
      { key: "output_format", label: "Output format", type: "textarea", rows: 2 },
      { key: "samples", label: "Samples students see", type: "cases", initial: [{ input: "", output: "" }] },
      { key: "tests", label: "Hidden tests", type: "cases", initial: [{ input: "", output: "" }] },
    ],
    convert: { topics: lineList },
  }),
  section({
    name: "aptitude",
    label: "Aptitude",
    title: (item) => item.question,
    subtitle: (item) => item.category,
    fields: [
      { key: "category", label: "Category", type: "select", options: ["quantitative", "logical", "verbal"] },
      { key: "question", label: "Question", type: "textarea", rows: 3 },
      { key: "correct_option", label: "Correct option" },
      { key: "wrong_options", label: "Three wrong options (one per line)", type: "textarea", rows: 3 },
      { key: "explanation", label: "Explanation", type: "textarea", rows: 2 },
    ],
    convert: { wrong_options: lineList },
  }),
  section({
    name: "companies",
    label: "Companies",
    title: (item) => item.name,
    subtitle: (item) => item.rounds.join(", "),
    fields: [
      { key: "name", label: "Company name" },
      { key: "description", label: "Description", type: "textarea", rows: 2 },
      { key: "rounds", label: "Rounds", initial: "aptitude, coding, hr", hint: "Comma separated: aptitude, coding, technical, hr" },
      { key: "topics", label: "Coding topics to focus on", required: false, hint: "Comma separated, for example: arrays, graphs" },
      { key: "notes", label: "Notes for students", type: "textarea", required: false, hint: "Only add what you know about the process, and say where it came from." },
    ],
    convert: { rounds: commas, topics: commas },
  }),
  section({
    name: "events",
    label: "Events",
    title: (item) => item.title,
    subtitle: (item) => `${item.date} · ${item.kind}`,
    fields: [
      { key: "title", label: "Title" },
      { key: "company", label: "Company (optional)", required: false, hint: "Use the same name as a company profile to get its rounds." },
      { key: "kind", label: "Type", type: "select", options: ["campus drive", "internship opening", "hackathon", "job fair"] },
      { key: "date", label: "Event date", type: "date" },
      { key: "registration_deadline", label: "Register by (optional)", type: "date", required: false },
      { key: "link", label: "Link (optional)", type: "url", required: false },
      { key: "description", label: "Description", type: "textarea" },
    ],
  }),
];
