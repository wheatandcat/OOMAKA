import { Modal } from "@mantine/core";
import { DatePicker, type DateValue } from "@mantine/dates";
import { memo, useState } from "react";
import { api } from "~/trpc/react";
import type dayjs from "~/utils/dayjs";
import { getEmoji } from "~/utils/emoji";

type Props = {
  urlId: string;
  id?: string;
  date?: DateValue;
  emoji?: string;
  value?: string;
  maxDate: dayjs.Dayjs;
  minDate: dayjs.Dayjs;
};

const InputItem = (props: Props) => {
  const [isComposing, setIsComposing] = useState(false);
  const [draftText, setDraftText] = useState<string>();
  const [newDate, setNewDate] = useState<DateValue>(null);
  const [isOpen, setIsOpen] = useState(false);

  const savedText = props.value ?? "";
  const value = draftText ?? savedText;
  const date = props.id ? (props.date ?? null) : newDate;
  const utils = api.useUtils();
  const refreshSchedules = () =>
    utils.schedule.fetch.invalidate({ urlId: props.urlId });
  const createMutation = api.schedule.create.useMutation({
    onSuccess: async () => {
      await refreshSchedules();
      setDraftText(undefined);
      setNewDate(null);
    },
  });
  const deleteMutation = api.schedule.delete.useMutation({
    onSuccess: refreshSchedules,
  });
  const updateMutation = api.schedule.update.useMutation({
    onSuccess: async () => {
      await refreshSchedules();
      setDraftText(undefined);
    },
  });
  const loading =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  const save = (selectedDate: DateValue, emoji: string) => {
    const variables = {
      urlId: props.urlId,
      day: selectedDate?.getDate() ?? 99,
      date: selectedDate ?? props.maxDate.toDate(),
      emoji,
      text: value,
    };
    if (props.id) {
      updateMutation.mutate({ ...variables, id: props.id });
    } else {
      createMutation.mutate(variables);
    }
  };

  const saveText = () => {
    if (loading || draftText === undefined || value === savedText) return;
    if (value) {
      save(date, props.emoji || (date ? "" : getEmoji(props.minDate)));
    } else if (props.id) {
      deleteMutation.mutate({ id: props.id });
    }
  };

  const onChangeDate = (selectedDate: DateValue) => {
    if (loading) return;
    if (props.id || value) {
      save(selectedDate, selectedDate ? "" : getEmoji(props.minDate));
    } else {
      setNewDate(selectedDate);
    }
    setIsOpen(false);
  };

  return (
    <div className="input-item items-center">
      <div className="relative block h-6">
        <span
          className="-translate-y-1/2 absolute top-1/2 h-4 w-4 transform cursor-pointer rounded text-center sm:hover:bg-blue-100"
          onClick={() => setIsOpen(true)}
        >
          {(() => {
            if (props.emoji) {
              return props.emoji;
            }

            if (date) {
              return date.getDate();
            }
            return "🗓️";
          })()}
        </span>
        <Modal opened={isOpen} onClose={() => setIsOpen(false)}>
          <div className="mb-5 flex flex-col items-center justify-center">
            <DatePicker
              value={date}
              onChange={onChangeDate}
              defaultDate={props.minDate.toDate()}
              minDate={props.minDate.toDate()}
              maxDate={props.maxDate.toDate()}
              locale="ja"
              monthLabelFormat="YYYY年M月"
            />
            <br />
            <button
              type="button"
              className="rounded bg-blue-500 px-4 py-2 font-bold text-white hover:bg-blue-700"
              onClick={() => onChangeDate(null)}
            >
              日付を解除
            </button>
          </div>
        </Modal>

        <input
          type="text"
          className="block w-full border-gray-300 border-b py-1 pl-7 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:text-gray-300 sm:pl-5"
          placeholder="タスクを入力"
          value={value}
          onChange={(e) => {
            const text = e.currentTarget.value;
            setDraftText(text === savedText ? undefined : text);
          }}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          onBlur={() => {
            if (value) saveText();
            else setDraftText(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !isComposing) saveText();
          }}
          maxLength={10}
          disabled={loading}
          enterKeyHint="done"
        />
      </div>
    </div>
  );
};

export default memo(InputItem);
