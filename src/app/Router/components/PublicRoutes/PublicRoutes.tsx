import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { Tutorial } from "@/pages";
import { Configuration, Instalation } from "@/pages/Tutorial/pages";
import { Layout as LayoutTutorial } from "@/pages/Tutorial";

const PublicRoures: React.FC = () => (
  <Routes>
    <Route path="/" element={<Tutorial />} />
    <Route key="index" element={<LayoutTutorial />}>
      <Route path="/configuration" element={<Configuration />} />
      <Route path="/instalation" element={<Instalation />} />
      <Route path="/success" element={<Navigate to="/" replace />} />
    </Route>
    <Route path="*" element={<Tutorial />} />
  </Routes>
);

export default PublicRoures;
