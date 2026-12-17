import localFont from "next/font/local";
import { memo } from "react";
import type { Schedule } from "~/generated/prisma/client";
import type dayjs from "~/utils/dayjs";
import InputItem from "./InputItem";
import ShareItem from "./ShareItem";

const MAX_ITEMS = 5;

// Google Fonts経由だとVercelのビルドで取得に失敗することがあるため、セルフホストする
const bigShoulders = localFont({
  src: "../fonts/BigShoulders-latin.woff2",
  weight: "400 700",
  display: "swap",
});

type Props = {
  urlId: string;
  date: dayjs.Dayjs;
  items: Schedule[];
  share?: boolean;
};

const monthText = [
  "JUN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const createArray = (length: number): number[] => {
  return Array.from({ length }, (_, i) => i);
};

const Items = (props: Props) => {
  const { items } = props;
  const month = Number(props.date.format("M"));
  const monthItem = [...(monthText[month - 1] ?? "")];

  return (
    <div className="flex px-8 sm:w-fit sm:px-0">
      <div>
        <div
          className={`w-6 text-center font-bold text-4xl text-gray-300 ${bigShoulders.className}`}
        >
          {month}
        </div>
        <div className="month-title text-center text-gray-300">
          {monthItem.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      </div>
      <div className="w-4/5 py-2 pl-3 font-bold text-base text-gray-600 sm:w-fit sm:text-xs">
        {items.map((t) => {
          if (props.share) {
            return (
              <ShareItem
                key={t.id}
                date={t.date}
                emoji={t.emoji ?? ""}
                value={t.text}
              />
            );
          }

          return (
            <InputItem
              key={t.id}
              urlId={props.urlId}
              id={t.id}
              emoji={t.emoji ?? ""}
              date={t.day === 99 ? null : t.date}
              value={t.text}
              minDate={props.date}
              maxDate={props.date.endOf("month")}
            />
          );
        })}

        {(() => {
          if (items.length < MAX_ITEMS) {
            if (props.share) {
              return <ShareItem noEmoji />;
            }
            return (
              <InputItem
                urlId={props.urlId}
                minDate={props.date}
                maxDate={props.date.endOf("month")}
              />
            );
          }
          return null;
        })()}

        {(() => {
          if (items.length <= MAX_ITEMS - 1) {
            const itemClass = "input-item";
            const myArray = createArray(MAX_ITEMS - 1 - items.length);
            return myArray.map((_, index) => {
              const firstClass =
                index === 0 && !props.share ? "input-item-first" : "";
              return (
                <div
                  className={`${itemClass} ${firstClass} border-gray-300 border-b`}
                  // biome-ignore lint/suspicious/noArrayIndexKey: 空行を並べるだけの固定リストのため
                  key={index}
                />
              );
            });
          }
          return null;
        })()}
      </div>
    </div>
  );
};

export default memo(Items);
