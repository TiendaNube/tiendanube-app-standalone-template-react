import { useContext } from "react";
import { AuthContext } from "@/app/AuthProvider/AuthContext";

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth requires AuthProvider");
  return context;
};

export default useAuth;
