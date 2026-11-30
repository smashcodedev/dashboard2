import React from "react";

export default function StateShower({ sale }) {
  const latestEvent = sale?.statusHistory?.reduce((latest, current) => {
    const latestTime = latest?.date?.seconds || latest?.data?.seconds || 0;
    const currentTime = current?.date?.seconds || current?.data?.seconds || 0;
    return currentTime > latestTime ? current : latest;
  });

  const formatNice = (event) => {
    const ts = event?.date || event?.data;
    if (!ts?.seconds) return "-";

    const date = new Date(ts.seconds * 1000);

    const dayMonth = date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
    });

    const time = date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return `${dayMonth} at ${time}`;
  };

  return (
    <div className="text-xs leading-tight">
      <div className="text-gray-500 ">
        {formatNice(latestEvent)}
      </div>
    </div>
  );
}