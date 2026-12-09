export const OverviewCard = ({ label, value, color, icon, pluso, plus }) => (
    <div
        style={{
            ...cardStyle,
            borderLeft: `6px solid ${color}`,
            background: `linear-gradient(145deg, rgb(var(--c-s4)), rgb(var(--c-s3)))`,
        }}
    >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ fontSize: "28px", color }}>{icon}</div>
            <div>
                <p style={{ fontSize: "14px", color: "rgb(var(--c-text))" }}>{label}</p>
                <h3 style={{ fontSize: "20px", fontWeight: "700", color }}>
                    {value}{" "}
                    {pluso ? (
                        <p>
                            {pluso} ({plus})
                        </p>
                    ) : (
                        ""
                    )}
                </h3>
            </div>
        </div>
    </div>
);

/* Styles */
const pageStyle = {
    padding: "32px",
    minHeight: "100vh",
    fontFamily: "'Inter', sans-serif",
};
const titleStyle = { color: "rgb(var(--c-text))", fontSize: "32px", marginBottom: "24px" };
const metricsGrid = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "24px",
    marginBottom: "32px",
};
const cardStyle = {
    padding: "22px 24px",
    borderRadius: "14px",
    boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
    transition: "transform 0.2s, box-shadow 0.2s",
    cursor: "pointer",
};

export { pageStyle, titleStyle, metricsGrid, cardStyle }