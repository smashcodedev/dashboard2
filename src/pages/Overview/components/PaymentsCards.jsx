// import { metricsGrid, OverviewCard } from './OverviewCard'
// import { CreditCard, DollarSign, EqualApproximatelyIcon, LucideListOrdered, TrendingDown, Tv } from 'lucide-react'
// import { format } from '../utils/OverviewFormating'

// export default function PaymentsCards({ totalToReceive, totalReceived, pendingAmount, inReturnSummary, summary }) {
//     const final = totalToReceive - inReturnSummary?.totalFreeShipping - summary?.advertisement - summary?.damagSalesFor
//     const finalTotalRecieved = final - totalReceived

//     console.log(summary)
//     return (
//         <>
//             <div style={metricsGrid} className="mt-6">
//                 <OverviewCard
//                     icon={<CreditCard />}
//                     label="To Receive"
//                     value={`Rs ${format(totalToReceive)}`}
//                     color="#0ea5e9"
//                 />
//                 <OverviewCard
//                     icon={<LucideListOrdered />}
//                     label="Reurned Orders Amount"
//                     value={`Rs ${format(inReturnSummary?.totalFreeShipping)}`}
//                     color="#ff5690"
//                 />
//                 <OverviewCard
//                     icon={<DollarSign />}
//                     label="Reattempt Orders Costs"
//                     value={`Rs ${format(summary?.damagSalesFor || 0)}`}
//                     color="#f43f5e"
//                 />
//             </div>


//             <div style={metricsGrid} >
//                 <OverviewCard
//                     icon={<Tv />}
//                     label="Advertisement Amount"
//                     value={`Rs ${format(summary?.advertisement)}`}
//                     color="#5598f0"
//                 />
//             </div>

//             <div style={metricsGrid}>
//                 <OverviewCard
//                     icon={<EqualApproximatelyIcon />}
//                     label="Final Payment To Receive Amount"
//                     value={`Rs ${format(final)}`}
//                     color="#8b5cf6"
//                 />


//                 <OverviewCard
//                     icon={<TrendingDown />}
//                     label="Pending"
//                     value={`Rs ${format(finalTotalRecieved)}`}
//                     color="#f97316"
//                 />
//                 <OverviewCard
//                     icon={<DollarSign />}
//                     label="Received"
//                     value={`Rs ${format(totalReceived)}`}
//                     color="#22c55e"
//                 />
//             </div>
//         </>
//     )
// }



import { useState } from "react";
import { OverviewCard } from "./OverviewCard";
import {
  CreditCard,
  DollarSign,
  EqualApproximatelyIcon,
  LucideListOrdered,
  TrendingDown,
  Tv,
} from "lucide-react";
import { format } from "../utils/OverviewFormating";

/* ---------------- FLOW CONFIG (EDIT THIS ONLY) ---------------- */
const flowConfig = [
  {
    id: "rowAdvance",
    nodes: ["advance", "advanceOpen"],
    noArrows: true, // two separate numbers, not a flow
  },
  {
    id: "row1",
    nodes: ["toReceive"],
  },
  {
    id: "row2",
    nodes: ["returns", "damage"],
  },
  {
    id: "row3",
    nodes: ["final"],
  },
  {
    id: "row4",
    nodes: ["received"],
  },
  {
    id: "row5",
    nodes: ["pending"],
  }
];

/* ---------------- ARROW ---------------- */
function FlowArrowRight({ active }) {
  return (
    <div className="flex items-center justify-center px-2">
      <div
        className={`h-[2px] transition-all duration-300 ${active ? "w-10 bg-gray-300" : "w-10 bg-gray-300"
          } relative`}
      >
        <div className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400">
          ➜
        </div>
      </div>
    </div>
  );
}

/* ---------------- MAIN COMPONENT ---------------- */
export default function PaymentsCards({
  totalToReceive,
  totalReceived,
  inReturnSummary,
  summary,
}) {
  const [hovered, setHovered] = useState(null);

  const returns = inReturnSummary?.totalFreeShipping || 0;
  // const ads = summary?.advertisement || 0;
  const damage = summary?.damagSalesFor || 0;

  const final = totalToReceive - returns - damage;
  const pending = final - totalReceived;

  const active = hovered !== null;

  /* ---------------- DATA MAP ---------------- */
  const getData = (type) => {
    const map = {
      advance: {
        icon: DollarSign,
        label: "Advance Received (delivered orders)",
        value: summary?.advanceDelivered || 0,
        color: "#14b8a6",
      },
      advanceOpen: {
        icon: DollarSign,
        label: "Advance Held (orders not delivered yet)",
        value: summary?.advanceOpen || 0,
        color: "#06b6d4",
      },
      toReceive: {
        icon: CreditCard,
        label: "To Receive",
        value: totalToReceive,
        color: "#0ea5e9",
      },
      returns: {
        icon: LucideListOrdered,
        label: "Returned Orders Delievery Fee",
        value: returns,
        color: "#ff5690",
      },
      damage: {
        icon: DollarSign,
        label: "Reattempt Delivery Cost",
        value: damage,
        color: "#f43f5e",
      },
      // ads: {
      //   icon: Tv,
      //   label: "Advertisement",
      //   value: ads,
      //   color: "#8898f0",
      // },
      final: {
        icon: EqualApproximatelyIcon,
        label: "Final Amount",
        value: final,
        color: "#8b5cf6",
      },
      pending: {
        icon: TrendingDown,
        label: "Pending",
        value: pending,
        color: "#f97316",
      },
      received: {
        icon: DollarSign,
        label: "Received",
        value: totalReceived,
        color: "#22c55e",
      },
    };

    return map[type];
  };


  console.log(summary)
  return (
    <div className="mt-6 space-y-10 w-full">

      {flowConfig.map((row) => (
        <div key={row.id} className="flex items-stretch w-full">

          {row.nodes.map((node, i) => {
            const data = getData(node);
            const Icon = data.icon;

            return (
              <div key={node} className="flex items-center flex-1">
                <div
                  onMouseEnter={() => setHovered(node)}
                  onMouseLeave={() => setHovered(null)}
                  className={`flex-1 transition-all duration-300 ${hovered === null || hovered === node
                      ? "scale-100 opacity-100"
                      : "scale-100 opacity-100"
                    }`}
                >
                  <OverviewCard
                    icon={<Icon />}
                    label={data.label}
                    value={`Rs ${format(data.value)}`}
                    color={data.color}
                  />
                </div>

                {i !== row.nodes.length - 1 && !row.noArrows && (
                  <FlowArrowRight active={active} />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}