import ReactDOM from "react-dom/client";
import App from "@/app";

import "@nimbus-ds/styles/dist/index.css";
import "./main.css";

localStorage.removeItem("auth");
sessionStorage.removeItem("auth");

ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
