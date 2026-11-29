"use client";

import Script from "next/script";
import { useCallback, useEffect } from "react";
import "@/features/vlibras/types";
import {
  VLIBRAS_SCRIPT_URL,
  DEFAULT_VLIBRAS_OPTIONS,
  isVLibrasElementMounted,
  pinVLibrasToCorner,
} from "@/features/vlibras/vlibras";

/**
 * Componente isolado para integração do widget oficial do VLibras (Suíte VLibras / MGI / UFPB).
 *
 * Requisitos técnicos atendidos:
 * - Carregamento via mecanismo oficial do Next.js (next/script) com estratégia lazyOnload.
 * - Inicialização estritamente no navegador sem acesso a window/document durante SSR.
 * - Prevenção de elementos ou instâncias duplicadas em remontagens do React 19 / Strict Mode e navegações de rota.
 * - Tipagem TypeScript estrita em "@/features/vlibras/types" sem uso de `any`.
 * - Não adiciona dependências externas ou serviços pagos.
 * - Degradação graciosa: se o script externo falhar, o PokeSAD continua operando normalmente.
 */
export function VLibrasWidget() {
  const initWidget = useCallback(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;

    // Se o elemento flutuante oficial já foi injetado no DOM, não duplicar
    if (isVLibrasElementMounted(document)) {
      pinVLibrasToCorner(document);
      return;
    }

    if (window.VLibras?.Widget) {
      try {
        new window.VLibras.Widget({ ...DEFAULT_VLIBRAS_OPTIONS });
        pinVLibrasToCorner(document);
      } catch (err) {
        console.warn("[VLibras] Não foi possível inicializar o widget:", err);
      }
    }
  }, []);

  // Garante inicialização caso o script já esteja em cache/carregado antes do mount
  useEffect(() => {
    initWidget();
  }, [initWidget]);

  const handleError = useCallback(() => {
    console.warn(
      "[VLibras] Script oficial indisponível no momento. A aplicação continuará operando normalmente.",
    );
  }, []);

  return (
    <Script
      src={VLIBRAS_SCRIPT_URL}
      strategy="lazyOnload"
      onReady={initWidget}
      onError={handleError}
    />
  );
}
