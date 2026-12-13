import styled from "styled-components";
import type { ComponentProps, NoteItem } from "../../types";
import { useStore } from "../../Store";
import { changeItemProperty } from "../Window/helper";

function Note({ windowItem, windowObj }: ComponentProps<NoteItem>) {
  const windowData = useStore((state) => state.windowData);
  const setWindowData = useStore((state) => state.setWindowData);

  return (
    <NoteArea
      data-cy={`note-${windowItem.id}`}
      aria-label="Note"
      value={windowItem.text}
      placeholder="Write your note here…"
      spellCheck={false}
      onChange={(event) =>
        changeItemProperty(
          windowObj,
          windowData,
          setWindowData,
          windowItem,
          "text",
          event.target.value,
        )
      }
    />
  );
}

const NoteArea = styled.textarea`
  display: block;
  flex: 1 1 auto;
  box-sizing: border-box;
  width: 100%;
  min-height: 7rem;
  margin: 0;
  padding: 0.45rem 0.5rem;
  font-family: "Vazirmatn", Tahoma, "Segoe UI", sans-serif;
  font-size: 0.85rem;
  line-height: 1.6;
  resize: none;
`;

export default Note;
