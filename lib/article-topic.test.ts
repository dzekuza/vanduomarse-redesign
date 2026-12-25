import { describe, expect, it } from "vitest";
import { articleTopic, GENERAL_TOPIC } from "./article-topic";

const label = (slug: string) => articleTopic({ slug }).label;

describe("articleTopic", () => {
  it("reads the topic from the slug", () => {
    expect(label("vandenlenciu-sportas-pradedantiesiems")).toBe("Vandenlentės");
    expect(label("wake-parkas-pradedantiesiems-kabeline-trasa")).toBe("Vandenlentės");
    expect(label("pirties-nauda-ir-saugus-lankymasis")).toBe("Pirtis");
    expect(label("vestuves-prie-ezero-kaune")).toBe("Vestuvės");
    expect(label("renginio-planavimas")).toBe("Šventės");
    expect(label("mergvakario-idejos")).toBe("Mergvakariai ir bernvakariai");
  });
  it("falls back to the general topic", () => {
    expect(articleTopic({ slug: "pirtiniai-kiti-dalykai" })).toBe(GENERAL_TOPIC);
    expect(articleTopic({ slug: "naujienos" })).toBe(GENERAL_TOPIC);
  });
  it("never sends visitors to a page that is switched off", () => {
    const topic = articleTopic({ slug: "vestuves-prie-ezero-kaune" }, ["vestuves"]);
    expect(topic.label).toBe("Vestuvės");
    expect(topic.cta).toBe(GENERAL_TOPIC.cta);
  });
});
