import { useNavigate } from "react-router-dom";
import axios from "@/app/Axios";
import { useConfig } from "@/hooks";

const useAuthentication = () => {
  const navigate = useNavigate();
  const { config } = useConfig();

  const onAuthentication = () => {
    if (!config?.apiURL) {
      navigate("/configuration");
      return;
    }
    window.location.assign(axios.getUri({ baseURL: config.apiURL, url: "/auth/login" }));
  };

  return { onAuthentication };
};

export default useAuthentication;
