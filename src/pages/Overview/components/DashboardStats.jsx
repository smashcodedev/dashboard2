import React, { useState } from 'react'
import DatesController from './DatesController'
import TopStatsRow from './TopStatsRow'
import DeliveredShowCase from './DeliveredShowCase'
import PaymentsCards from './PaymentsCards'
import { isRangeValid } from '../utils/OverviewDateHelpers';
import useOverviewCalculations from './../hooks/useOverviewCalculations';

export default function DashboardStats({ setDateFilter, setCustomRange, dateFilter, startDate, endDate, platform, setPlatform, showMarketing, setShowMarketing, showDamage, setShowDamage }) {
    const [openRows, setOpenRows] = useState({});

    const { totalToReceive, totalReceived, pendingAmount, inProgressSummary, underProgressSummary, inReturnSummary, summary } = useOverviewCalculations(startDate, endDate, dateFilter, platform, showMarketing, showDamage)

    const isCustomRangeValid = isRangeValid(startDate, endDate);

    return (
        <>
            <DatesController showDamage={showDamage} setShowDamage={setShowDamage} showMarketing={showMarketing} setShowMarketing={setShowMarketing} setDateFilter={setDateFilter} setCustomRange={setCustomRange} dateFilter={dateFilter} startDate={startDate} endDate={endDate} platform={platform} setPlatform={setPlatform} />
            {
                !isCustomRangeValid && (
                    <div className="text-red-500 mb-2 font-medium">
                        Invalid date range! "From" date cannot be after "To" date.
                    </div>
                )
            }
            <TopStatsRow summary={summary} inReturnSummary={inReturnSummary} inProgressSummary={inProgressSummary} underProgressSummary={underProgressSummary} />
            <DeliveredShowCase summary={summary} openRows={openRows} setOpenRows={setOpenRows} />
            <PaymentsCards summary={summary} inReturnSummary={inReturnSummary} totalReceived={totalReceived} totalToReceive={totalToReceive} pendingAmount={pendingAmount} />
        </>
    )
}
