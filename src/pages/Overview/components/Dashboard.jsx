import DashboardStats from './DashboardStats'
import { pageStyle, titleStyle } from './OverviewCard'

export default function Dashboard({ setDateFilter, setCustomRange, dateFilter, startDate, endDate, platform, setPlatform, showMarketing, setShowMarketing, showDamage, setShowDamage }) {
    return (
        <div style={pageStyle} className="px-4 sm:px-8">
            <h2 style={titleStyle} className="font-bold">
                Dashboard Overview
            </h2>

            <DashboardStats showDamage={showDamage} setShowDamage={setShowDamage} showMarketing={showMarketing} setShowMarketing={setShowMarketing} platform={platform} setPlatform={setPlatform} setDateFilter={setDateFilter} setCustomRange={setCustomRange} dateFilter={dateFilter} startDate={startDate} endDate={endDate} />
        </div>
    )
}
