import { CalendarIcon } from "lucide-react";

export const getWebsiteOrderColumns = ({
  onAddClick,
  onDesignClick,
  onActivate,
  onDeactivate,
  addingId,
  Sales = [],
  isUpdating,
}) => {
  return [
    {
      label: "Date",
      key: "createdAt",
      render: (val) =>
        val ? (
          <span className="flex items-center gap-2 text-xs text-slate-600 font-bold whitespace-nowrap">
            <CalendarIcon size={12} />
            {val.toDate
              ? val.toDate().toLocaleDateString()
              : new Date(val).toLocaleDateString()}
          </span>
        ) : (
          "-"
        ),
    },

    { label: "Customer Name", key: "username" },
    {
      label: "Product Name",
      key: "products",
      render: (val) =>
        val ? (
          <span className="flex items-center gap-2 text-xs text-slate-600 font-bold whitespace-nowrap">
            {val.length > 1
              ? `${val[0].title} `
              : val?.map((p) => <p>{p.title}</p>)}
          </span>
        ) : (
          <>
          "-"
          </>
          
        ),
    },
    { label: "Email", key: "email" },
    { label: "Address", key: "address" },
    { label: "phone Number", key: "phone" },

    {
      label: "Status",
      key: "status",
      render: (_, row) => {
        const alreadyAdded = Sales.some(
          (sale) => sale?.websiteOrderid === row.id,
        );
        const active =
          row.active === true ||
          row.active === undefined ||
          row.active === null;


        return (
          <span
            className={`px-2 py-1 rounded text-xs font-semibold ${
              active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {alreadyAdded ? "Already Added" : active ? "Active" : "ignored"}
          </span>
        );
      },
    },

    {
      label: "Add To Sales",
      key: "addToSales",
      render: (_, row) => {
        const alreadyAdded = Sales.some(
          (sale) => sale?.websiteOrderid === row.id,
        );

        // const active = row.active === true;
        const active =
          row.active === true ||
          row.active === undefined ||
          row.active === null;

        return (
          <button
            onClick={() => onAddClick(row)}
            disabled={addingId === row.id || alreadyAdded || !active}
            className="px-3 py-1 text-xs font-bold text-white rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
          >
            Add To Sales
          </button>
        );
      },
    },

    // {
    //   label: "Activate",
    //   key: "activate",
    //   render: (_, row) => (
    //     <button
    //       onClick={() => onActivate(row)}
    //       disabled={isUpdating}
    //       className="px-3 py-1 text-xs font-bold text-white rounded-md bg-green-600 hover:bg-green-700 disabled:opacity-50"
    //     >
    //       Activate
    //     </button>
    //   ),
    // },

    {
      label: "Ignore",
      key: "deactivate",
      render: (_, row) => (
        <button
          onClick={() => onDeactivate(row)}
          disabled={isUpdating}
          className="px-3 py-1 text-xs font-bold text-white rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50"
        >
          Ignore the sale
        </button>
      ),
    },

    {
      label: "Design",
      key: "design",
      render: (_, row) => (
        <button
          onClick={() => onDesignClick(row)}
          className="px-3 py-1 text-xs font-bold text-white rounded-md bg-blue-600 hover:bg-blue-700"
        >
          See Design
        </button>
      ),
    },
  ];
};
