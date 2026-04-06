import React from "react";
import useStore from "../store/useStore";

const AnomalyTable = () => {
    const { anomalies, loading, addToast } = useStore();

    const handleDismiss = async (anomalyId) => {
        const confirmed = window.confirm(
            "Are you sure you want to dismiss this warning anomaly?",
        );
        if (!confirmed) return;

        try {
            const res = await fetch(`/api/anomalies/${anomalyId}/dismiss`, {
                method: "PATCH",
            });
            if (res.status === 403) {
                addToast({
                    type: "critical",
                    message: "Critical anomalies cannot be dismissed",
                });
                return;
            }
            if (res.ok) {
                // Remove from local state
                useStore
                    .getState()
                    .setAnomalies(
                        useStore
                            .getState()
                            .anomalies.filter((a) => a.id !== anomalyId),
                    );
                addToast({ type: "success", message: "Anomaly dismissed" });
            }
        } catch (err) {
            addToast({
                type: "critical",
                message: "Failed to dismiss anomaly",
            });
        }
    };

    const formatTime = (ts) => {
        if (!ts) return "";
        return new Date(ts).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatType = (type) => {
        return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    };

    if (loading.anomalies) {
        return (
            <div className="card">
                <div className="card-header">
                    <span className="card-title">Anomalies</span>
                </div>
                <div className="skeleton skeleton-chart" />
            </div>
        );
    }

    return (
        <div className="card">
            <div className="card-header">
                <span className="card-title">
                    Anomalies (Active + Recently Resolved)
                </span>
                <span className="badge badge-red">{anomalies.length}</span>
            </div>
            {anomalies.length === 0 ? (
                <div className="error-state" style={{ padding: 40 }}>
                    <div className="error-state-icon">✅</div>
                    <div className="error-state-msg">
                        No anomalies to display right now. All systems normal.
                    </div>
                </div>
            ) : (
                <div style={{ overflowX: "auto" }}>
                    <table className="anomaly-table">
                        <thead>
                            <tr>
                                <th>Gym</th>
                                <th>Type</th>
                                <th>Severity</th>
                                <th>Detected</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {anomalies.map((anomaly) => (
                                <tr key={anomaly.id || anomaly.anomaly_id}>
                                    <td style={{ fontWeight: 500 }}>
                                        {anomaly.gym_name || "Unknown"}
                                    </td>
                                    <td>
                                        {formatType(
                                            anomaly.type ||
                                                anomaly.anomaly_type ||
                                                "",
                                        )}
                                    </td>
                                    <td>
                                        <span
                                            className={`severity-badge ${anomaly.severity}`}
                                        >
                                            {(
                                                anomaly.severity || ""
                                            ).toUpperCase()}
                                        </span>
                                    </td>
                                    <td
                                        style={{
                                            fontSize: 12,
                                            color: "var(--text-secondary)",
                                        }}
                                    >
                                        {formatTime(anomaly.detected_at)}
                                    </td>
                                    <td>
                                        <span
                                            className={`status-badge ${anomaly.resolved ? "resolved" : "active"}`}
                                        >
                                            {anomaly.resolved
                                                ? "Resolved"
                                                : "Active"}
                                        </span>
                                    </td>
                                    <td>
                                        {anomaly.severity === "warning" &&
                                            !anomaly.dismissed && (
                                                <button
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() =>
                                                        handleDismiss(
                                                            anomaly.id ||
                                                                anomaly.anomaly_id,
                                                        )
                                                    }
                                                >
                                                    Dismiss
                                                </button>
                                            )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default AnomalyTable;
