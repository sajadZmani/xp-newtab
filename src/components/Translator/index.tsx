import { useState } from "react";
import styled from "styled-components";
import type { ComponentProps, Language, TranslatorItem } from "../../types";
import { useStore } from "../../Store";
import { changeItemProperty } from "../Window/helper";
import { languageNames, translateText } from "../../functions/translate";

function Translator({ windowItem, windowObj }: ComponentProps<TranslatorItem>) {
  const windowData = useStore((state) => state.windowData);
  const setWindowData = useStore((state) => state.setWindowData);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { from, to } = windowItem;

  function setField<K extends keyof TranslatorItem>(
    property: K,
    value: TranslatorItem[K],
  ) {
    changeItemProperty(
      windowObj,
      windowData,
      setWindowData,
      windowItem,
      property,
      value,
    );
  }

  async function runTranslation(
    source: string,
    sourceLanguage: Language,
    targetLanguage: Language,
  ) {
    const text = source.trim();
    if (!text) return;

    setIsBusy(true);
    setError(null);
    try {
      const translated = await translateText(
        text,
        sourceLanguage,
        targetLanguage,
      );
      setField("result", translated);
    } catch {
      setError("Translation failed. Check your connection and try again.");
    } finally {
      setIsBusy(false);
    }
  }

  function handleTranslate() {
    if (isBusy || !windowItem.source.trim()) return;
    void runTranslation(windowItem.source, from, to);
  }

  function reverseDirection() {
    if (isBusy) return;

    const nextFrom = to;
    const nextTo = from;
    const nextSource = windowItem.result || windowItem.source;

    setField("from", nextFrom);
    setField("to", nextTo);
    setField("source", nextSource);
    setField("result", "");
    if (nextSource.trim()) void runTranslation(nextSource, nextFrom, nextTo);
  }

  return (
    <Panel>
      <DirectionBar>
        <LanguageLabel dir={from === "fa" ? "rtl" : "ltr"}>
          {languageNames[from]}
        </LanguageLabel>
        <SwapButton
          type="button"
          data-cy={`translator-reverse-${windowItem.id}`}
          aria-label="Reverse languages"
          title="Reverse languages"
          disabled={isBusy}
          onClick={reverseDirection}
        >
          ⇄
        </SwapButton>
        <LanguageLabel dir={to === "fa" ? "rtl" : "ltr"}>
          {languageNames[to]}
        </LanguageLabel>
      </DirectionBar>

      <TextArea
        data-cy={`translator-source-${windowItem.id}`}
        aria-label={`Text in ${languageNames[from]}`}
        dir={from === "fa" ? "rtl" : "ltr"}
        value={windowItem.source}
        placeholder={
          from === "fa" ? "متن فارسی را وارد کنید…" : "Type English text…"
        }
        spellCheck={false}
        onChange={(event) => setField("source", event.target.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            handleTranslate();
          }
        }}
      />

      <ActionRow>
        <TranslateButton
          type="button"
          data-cy={`translator-translate-${windowItem.id}`}
          disabled={isBusy || !windowItem.source.trim()}
          onClick={handleTranslate}
        >
          {isBusy ? "Translating…" : "Translate"}
        </TranslateButton>
        <Hint>Ctrl + Enter</Hint>
      </ActionRow>

      {error && <ErrorText role="alert">{error}</ErrorText>}

      <TextArea
        data-cy={`translator-result-${windowItem.id}`}
        aria-label={`Translation in ${languageNames[to]}`}
        dir={to === "fa" ? "rtl" : "ltr"}
        value={windowItem.result}
        placeholder={
          to === "fa"
            ? "ترجمه اینجا نمایش داده می‌شود"
            : "Translation appears here"
        }
        readOnly
        spellCheck={false}
      />
    </Panel>
  );
}

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-height: 12rem;
  padding: 0.35rem;
  font-family: "Vazirmatn", Tahoma, "Segoe UI", sans-serif;
`;

const DirectionBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 1.5rem;
`;

const LanguageLabel = styled.span`
  font-size: 0.8rem;
  font-weight: bold;
`;

const SwapButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 1.7rem;
  min-height: 1.35rem;
  padding: 0 0.2rem;
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1;
`;

const TextArea = styled.textarea`
  display: block;
  flex: 1 1 0;
  box-sizing: border-box;
  width: 100%;
  min-height: 4rem;
  margin: 0;
  padding: 0.4rem 0.45rem;
  font-family: inherit;
  font-size: 0.85rem;
  line-height: 1.6;
  resize: none;
`;

const ActionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
`;

const TranslateButton = styled.button`
  min-width: 5.5rem;
  min-height: 1.4rem;
  padding: 0 0.6rem;
  font-family: inherit;
  font-size: 0.75rem;
`;

const Hint = styled.span`
  font-size: 0.62rem;
  opacity: 0.55;
`;

const ErrorText = styled.p`
  margin: 0;
  font-size: 0.7rem;
  color: #b00000;
`;

export default Translator;
