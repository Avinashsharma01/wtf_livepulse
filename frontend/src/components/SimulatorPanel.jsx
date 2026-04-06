import React, { useState } from "react";
import useStore from "../store/useStore";

const SimulatorPanel = () => {
    const { simulatorStatus, simulatorSpeed, setSimulatorStatus, addToast } =
        useStore();
    const [loading, setLoading] = useState(false);

    const handleStart = async (speed) => {
        setLoading(true);
        try {
            const res = await fetch("/api/simulator/start", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ speed }),
            });
            if (res.ok) {
                const data = await res.json();
                setSimulatorStatus(data.status, speed);
                addToast({
                    type: "success",
                    message: `Simulator started at ${speed}x speed`,
                });
            }
        } catch (err) {
            addToast({
                type: "critical",
                message: "Failed to start simulator",
            });
        }
        setLoading(false);
    };

    const handleStop = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/simulator/stop", { method: "POST" });
            if (res.ok) {
                setSimulatorStatus("paused");
                addToast({ type: "warning", message: "Simulator paused" });
            }
        } catch (err) {
            addToast({ type: "critical", message: "Failed to stop simulator" });
        }
        setLoading(false);
    };

    const handleReset = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/simulator/reset", { method: "POST" });
            if (res.ok) {
                setSimulatorStatus("stopped");
                addToast({
                    type: "success",
                    message: "Simulator reset to baseline",
                });
            }
        } catch (err) {
            addToast({
                type: "critical",
                message: "Failed to reset simulator",
            });
        }
        setLoading(false);
    };

    return (
        <div className="sim-panel">
            <div className="sim-left">
                <span className="sim-label">Simulator</span>
                <span className={`sim-status ${simulatorStatus}`}>
                    {simulatorStatus.toUpperCase()}
                </span>
            </div>

            <div className="sim-controls">
                {simulatorStatus !== "running" ? (
                    <>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleStart(1)}
                            disabled={loading}
                            data-testid="simulator-start"
                        >
                            ▶ 1x
                        </button>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleStart(5)}
                            disabled={loading}
                        >
                            ▶ 5x
                        </button>
                        <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleStart(10)}
                            disabled={loading}
                        >
                            ▶ 10x
                        </button>
                    </>
                ) : (
                    <button
                        className="btn btn-danger btn-sm"
                        onClick={handleStop}
                        disabled={loading}
                    >
                        ⏸ Pause
                    </button>
                )}

                <button
                    className="btn btn-ghost btn-sm"
                    onClick={handleReset}
                    disabled={loading}
                >
                    ↺ Reset
                </button>
            </div>

            <div className="sim-meta">
                {simulatorStatus === "running"
                    ? `Speed ${simulatorSpeed}x`
                    : "Ready"}
            </div>
        </div>
    );
};

export default SimulatorPanel;
