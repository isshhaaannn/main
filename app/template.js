"use client";

import { ViewTransition } from "react";

// Every page change moves the same way: see "Pages" in styles/flora/system.scss.
export default function Template({ children }) {
  return (
    <ViewTransition enter="vt-arrive" exit="vt-pass" default="none">
      <div className="page-view">{children}</div>
    </ViewTransition>
  );
}
