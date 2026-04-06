import React from "react";
import useStore from "../store/useStore";
import AnimatedNumber from "./AnimatedNumber";

const OccupancyWidget = () => {
    const { gymLiveData, wsConnected, loading } = useStore();

    if (loading.live || !gymLiveData) {
        return (
            <div className="card">
                <div className="card-header">
                    <span className="card-title">Live Occupancy</span>
                </div>
                <div className="skeleton skeleton-title" />
                <div
                    className="skeleton skeleton-text"
                    style={{ width: "60%" }}
                />
                <div
                    className="skeleton"
                    style={{ height: 6, marginTop: 12 }}
                />
            </div>
        );
    }

    const { current_occupancy, capacity, occupancy_pct } = gymLiveData;
    const pct =
        occupancy_pct || Math.round((current_occupancy / capacity) * 100);

    let colorClass = "occ-green";
    let barColor = "var(--green)";
    if (pct > 85) {
        colorClass = "occ-red";
        barColor = "var(--red)";
    } else if (pct >= 60) {
        colorClass = "occ-yellow";
        barColor = "var(--yellow)";
    }

    return (
        <div className="card">
            <div className="card-header">
                <span className="card-title">Live Occupancy</span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span
                        className={`status-dot ${wsConnected ? "connected" : "disconnected"}`}
                    />
                    <span
                        style={{ fontSize: 11, color: "var(--text-secondary)" }}
                    >
                        {wsConnected ? "LIVE" : "DISCONNECTED"}
                    </span>
                </div>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
                <AnimatedNumber
                    value={current_occupancy}
                    className={`kpi-value ${colorClass}`}
                    data-testid="occupancy-count"
                    duration={400}
                />
                <span style={{ fontSize: 16, color: "var(--text-secondary)" }}>
                    / {capacity}
                </span>
            </div>
            <div className="kpi-label" style={{ marginTop: 4 }}>
                <AnimatedNumber
                    value={pct}
                    className={colorClass}
                    suffix="%"
                    duration={400}
                />{" "}
                capacity
            </div>
            <div className="occ-bar">
                <div
                    className="occ-bar-fill"
                    style={{
                        width: `${Math.min(pct, 100)}%`,
                        background: barColor,
                    }}
                />
            </div>
        </div>
    );
};

export default OccupancyWidget;
