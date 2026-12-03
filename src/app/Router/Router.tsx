import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Box, Button, Text } from "@nimbus-ds/components";

import { useAuth } from "@/hooks";
import { PrivateRoutes, PublicRoures } from "./components";

const Router: React.FC = () => {
  const { status, refreshSession } = useAuth();
  const { pathname } = useLocation();
  const { t } = useTranslation("translations");

  if (status === "authenticated") return <PrivateRoutes />;
  if (pathname === "/configuration" || status === "anonymous") return <PublicRoures />;

  return (
    <Box
      minHeight="100vh"
      display="flex"
      flexDirection="column"
      gap="4"
      alignItems="center"
      justifyContent="center"
    >
      <Text role="status">{t(status === "loading" ? "auth.loading" : "auth.error")}</Text>
      {status === "error" && (
        <Button appearance="primary" onClick={() => void refreshSession()}>
          {t("auth.retry")}
        </Button>
      )}
      <Button as={Link} to="/configuration">
        {t("auth.configure")}
      </Button>
    </Box>
  );
};

export default Router;
