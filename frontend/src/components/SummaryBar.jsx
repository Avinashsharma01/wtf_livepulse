import React from "react";
import useStore from "../store/useStore";
import AnimatedNumber from "./AnimatedNumber";

const SummaryBar = () => {
    const { summary } = useStore();

    const formatCurrency = (val) => {
        if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
        if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
        return `₹${val.toFixed(0)}`;
    };

    return (
        <div className="summary-bar">
            <div className="summary-item summary-item-occupancy">
                <div
                    className="summary-icon"
                    style={{
                        background: "var(--green-dim)",
                        color: "var(--green)",
                    }}
                >
                    🏃
                </div>
                <div className="summary-content">
                    <div
                        className="kpi-value small summary-value"
                        style={{ color: "var(--green)" }}
                    >
                        <AnimatedNumber
                            value={summary.total_checked_in}
                            duration={350}
                        />
                    </div>
                    <div className="kpi-label">
                        Members Checked In (All Gyms)
                    </div>
                </div>
            </div>

            <div className="summary-item summary-item-revenue">
                <div
                    className="summary-icon"
                    style={{
                        background: "var(--accent-glow)",
                        color: "var(--accent)",
                    }}
                >
                    💰
                </div>
                <div className="summary-content">
                    <div
                        className="kpi-value small"
                        style={{ color: "var(--accent)" }}
                    >
                        {formatCurrency(summary.total_today_revenue)}
                    </div>
                    <div className="kpi-label">Today's Revenue (All Gyms)</div>
                </div>
            </div>

            <div className="summary-item summary-item-anomaly">
                <div
                    className="summary-icon"
                    style={{
                        background:
                            summary.active_anomalies > 0
                                ? "var(--red-dim)"
                                : "var(--bg-card)",
                        color:
                            summary.active_anomalies > 0
                                ? "var(--red)"
                                : "var(--text-secondary)",
                    }}
                >
                    ⚠️
                </div>
                <div className="summary-content">
                    <div
                        className="kpi-value small summary-value"
                        style={{
                            color:
                                summary.active_anomalies > 0
                                    ? "var(--red)"
                                    : "var(--text-secondary)",
                        }}
                    >
                        <AnimatedNumber
                            value={summary.active_anomalies}
                            duration={350}
                        />
                    </div>
                    <div className="kpi-label">Active Anomalies</div>
                </div>
            </div>
        </div>
    );
};

export default SummaryBar;
