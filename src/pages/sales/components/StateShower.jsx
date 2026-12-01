import { formatPkDate, formatPkTime } from "../../../utils/pkTime";
import React from "react";

export default function StateShower({ sale }) {
  const latestEvent = sale?.statusHistory?.reduce((latest, current) => {
    const latestTime = latest?.date?.seconds || latest?.data?.seconds || 0;
    const currentTime = current?.date?.seconds || current?.data?.seconds || 0;
    return currentTime > latestTime ? current : latest;
  });

  const formatNice = (event) => {
    const ts = event?.date || event?.data;
    if (!ts) return "-";
    return `${formatPkDate(ts)} at ${formatPkTime(ts)}`;
  };

  return (
    <div className="text-xs leading-tight">
      <div className="text-gray-500 ">
        {formatNice(latestEvent)}
      </div>
    </div>
  );
}