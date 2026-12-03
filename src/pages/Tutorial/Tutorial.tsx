import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Box, Title, Text, Button } from "@nimbus-ds/components";
import { CogIcon } from "@nimbus-ds/icons";
import { useAuthentication, useConfig } from "@/hooks";
import IMG from "./empty-manager-tablet.png";

const Tutorial: React.FC = () => {
  const { onAuthentication } = useAuthentication();
  const { config } = useConfig();
  const { t } = useTranslation("translations");
  return (
    <Box
      width="100%"
      minHeight="100vh"
      display="flex"
      justifyContent="center"
      alignItems="center"
      flexDirection="column"
      backgroundColor="neutral-background"
    >
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        marginX={{ xs: "5", lg: "none" }}
      >
        <Box display={{ xs: "none", lg: "flex" }} maxWidth="60%">
          <img src={IMG} alt="" />
        </Box>
        <Box
          display="flex"
          flexDirection="column"
          gap="2"
          maxWidth={{ md: "100%", lg: "35%" }}
        >
          <Title textAlign="left">
            {config ? t("auth.title") : "Bem-vindo ao processo de configuração do aplicativo"}
          </Title>
          <Text textAlign="left" fontSize="highlight" lineHeight="highlight">
            {config ? t("auth.description") : "Precisamos completar algumas informações para começar o desenvolvimento, fique tranquilo vamos te guiar pelos passos."}
          </Text>
          {config && (
            <Button appearance="primary" onClick={onAuthentication}>
              {t("auth.login")}
            </Button>
          )}
          <Button as={Link} to="/configuration" appearance={config ? "neutral" : "primary"}>
            <CogIcon />
            {t("auth.configure")}
          </Button>
        </Box>
      </Box>
    </Box>
  );
};

export default Tutorial;
