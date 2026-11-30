import { useState } from "react";
import { useOverviewData } from "./hooks/useOverviewData";
import Dashboard from "./components/Dashboard";

function Overview() {
  const [dateFilter, setDateFilter] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [showMarketing, setShowMarketing] = useState(true);
  const [showDamage, setShowDamage] = useState(true);
  const [customRange, setCustomRange] = useState([null, null]);
  const [startDate, endDate] = customRange;

  const { isLoading } = useOverviewData(startDate, endDate, dateFilter)


  if (isLoading) {
    return (
      <div className="text-gray-400 text-lg">Loading dashboard overview...</div>
    );
  }

  return (
    <Dashboard showDamage={showDamage} setShowDamage={setShowDamage} showMarketing={showMarketing} setShowMarketing={setShowMarketing} platform={platform} setPlatform={setPlatform} setDateFilter={setDateFilter} setCustomRange={setCustomRange} dateFilter={dateFilter} startDate={startDate} endDate={endDate} />
  );
}



export default Overview;
