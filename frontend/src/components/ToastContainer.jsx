import React from 'react';
import useStore from '../store/useStore';

const ToastContainer = () => {
  const { toasts } = useStore();

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
