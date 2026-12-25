import { htmlToParagraphs } from "./articles";

export interface ArticleQuestion {
  question: string;
  /** Sanitised HTML of the answer. */
  answerHtml: string;
  answerText: string;
}

/** "Dažniausi klausimai", "Dažni klausimai", "D. U. K." and similar section titles. */
const FAQ_SECTION = /<h2>(?:(?!<\/h2>)[\s\S])*?(?:klausimai|D\.?\s?U\.?\s?K)(?:(?!<\/h2>)[\s\S])*?<\/h2>([\s\S]*?)(?=<h2>|$)/i;

const toText = (html: string) => htmlToParagraphs(html).join(" ");

/** Question = an `h3`, or a paragraph that starts with a bold question; the answer is everything up to the next one. */
function readQuestions(section: string): ArticleQuestion[] {
  const marked = section
    .replace(/<h3>([\s\S]*?)<\/h3>/g, "\u0000$1\u0001")
    .replace(/<p><strong>((?:(?!<\/strong>)[\s\S])*?\?)\s*<\/strong>\s*(?:<br\s*\/?>)?\s*/g, "\u0000$1\u0001<p>");
  const [before, ...parts] = marked.split("\u0000");
  // Anything (text, a photo) before the first question would be lost, so such a section stays as written.
  if (before.replace(/<p>\s*<\/p>/g, "").trim()) return [];
  return parts.map((part) => {
    const [question, answer = ""] = part.split("\u0001");
    return { question: toText(question), answerHtml: answer.replace(/<p>\s*<\/p>/g, "").trim(), answerText: toText(answer) };
  });
}

/**
 * Takes the questions section out of a sanitised article body, so the page can show it as a folding list with FAQPage
 * markup. The body comes back unchanged when there is no such section or it does not read as questions and answers.
 */
export function splitArticleFaq(html: string): { html: string; questions: ArticleQuestion[] } {
  const match = FAQ_SECTION.exec(html);
  if (!match) return { html, questions: [] };
  const questions = readQuestions(match[1]);
  if (questions.length < 2 || questions.some(({ question, answerText }) => !question || !answerText)) return { html, questions: [] };
  return { html: html.slice(0, match.index) + html.slice(match.index + match[0].length), questions };
}
