import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Box, Button, Card, useToast } from "@nimbus-ds/components";
import { FormField } from "@nimbus-ds/patterns";

import { IConfig } from "@/hooks/useConfig";
import { useConfig } from "@/hooks";

const Configuration: React.FC = () => {
  const { config, setConfig } = useConfig();
  const navigate = useNavigate();
  const { t } = useTranslation("translations");
  const { addToast } = useToast();

  const [form, setForm] = useState<IConfig>(config ?? ({} as IConfig));

  const onChange = (evt: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prevState: IConfig) => ({
      ...prevState,
      [evt.target.name]: evt.target.value,
    }));
  };

  return (
    <Card>
      <Card.Header title="Configurar variáveis" />
      <Box
        as="form"
        onSubmit={(evt) => {
          evt.preventDefault();
          try {
            setConfig(form);
            navigate("/instalation");
          } catch {
            addToast({ id: "invalid-api-url", type: "danger", text: t("auth.invalidApiUrl") });
          }
        }}
        display="flex"
        flexDirection="column"
        gap="4"
      >
        <FormField.Input
          id="appName"
          name="appName"
          label="Nome do aplicativo"
          onChange={onChange}
          value={form?.appName ?? ""}
        />
        <FormField.Input
          id="clientId"
          name="clientId"
          label="Client ID"
          onChange={onChange}
          value={form?.clientId ?? ""}
          required
        />
        <FormField.Input
          id="apiURL"
          name="apiURL"
          label="Endereço da API"
          placeholder="https://api.example.com"
          type="url"
          maxLength={2048}
          onChange={onChange}
          value={form?.apiURL ?? ""}
          required
        />
        <Button type="submit" appearance="primary">
          Salvar
        </Button>
      </Box>
    </Card>
  );
};

export default Configuration;
