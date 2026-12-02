import React from "react";
import { Navigate } from "react-router-dom";
import { useTranslation, Trans } from "react-i18next";
import { Box, Accordion, Text, Card, Link, Button } from "@nimbus-ds/components";
import { useAuthentication, useConfig } from "@/hooks";

const Instalation: React.FC = () => {
  const { t } = useTranslation("translations");
  const { config } = useConfig();
  const { onAuthentication } = useAuthentication();

  if (!config) return <Navigate to="/configuration" replace />;

  return (
    <Box width="100%">
      <Card padding="none">
        <Accordion selectedDefault="step-1">
          <Accordion.Item index="step-1">
            <Accordion.Header borderTop="none" title="1. Dados básicos" />
            <Accordion.Body>
              <Text fontSize="highlight" lineHeight="highlight">
                <Trans
                  i18nKey={t("tutorial.first")}
                  components={[
                    <Link
                      as="a"
                      href={`https://partners.nuvemshop.com.br/applications/update/${config?.clientId}`}
                      target="blank"
                      appearance="primary"
                      children=""
                    />,
                  ]}
                />
              </Text>
            </Accordion.Body>
          </Accordion.Item>
          <Accordion.Item index="step-2">
            <Accordion.Header title="2. Redirecionamento" />
            <Accordion.Body>
              <Text fontSize="highlight" lineHeight="highlight">
                <Trans
                  i18nKey="tutorial.second"
                  values={{ callbackUrl: `${config?.apiURL}/auth/install` }}
                  shouldUnescape
                  components={[
                    <Text as="span" fontWeight="bold" children="" />,
                  ]}
                />
              </Text>
            </Accordion.Body>
          </Accordion.Item>
          <Accordion.Item index="step-3">
            <Accordion.Header title="3. Autorização de URL" />
            <Accordion.Body>
              <Text fontSize="highlight" lineHeight="highlight">
                <Trans
                  i18nKey={t("tutorial.third", {
                    clientId: config?.clientId,
                  })}
                  components={[
                    <Text as="span" fontWeight="bold" children="" />,
                  ]}
                />
              </Text>
            </Accordion.Body>
          </Accordion.Item>
          <Accordion.Item index="step-4">
            <Accordion.Header title="4. Solicitação de aceite" />
            <Accordion.Body>
              <Text fontSize="highlight" lineHeight="highlight">
                <Trans
                  i18nKey={t("tutorial.fourth")}
                  components={[
                    <Text as="span" fontWeight="bold" children="" />,
                  ]}
                />
              </Text>
            </Accordion.Body>
          </Accordion.Item>
        </Accordion>
      </Card>
      <Box marginTop="4">
        <Button appearance="primary" onClick={onAuthentication}>
          {t("auth.login")}
        </Button>
      </Box>
    </Box>
  );
};

export default Instalation;
