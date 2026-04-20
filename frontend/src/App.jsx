import React from "react";
import { Route, Routes, Navigate } from "react-router";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
// import HomePage from "./pages/HomePage";

const App = () => {
  // Replace with real auth state (context, zustand, etc.)
  // const { authUser } = useAuthStore();
  const authUser = null;

  return (
    <div data-theme="bumblebee">
      <Routes>
        {/* <Route path="/" element={authUser ? <HomePage /> : <Navigate to="/login" />} /> */}
        <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/signup" element={!authUser ? <SignupPage /> : <Navigate to="/" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
};

export default App;
