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
          return [key, convert[key] ? convert[key].toText(item[key]) : String(item[key] ?? "")];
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
];
