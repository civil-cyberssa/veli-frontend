"use client"

import Script from "next/script"
import { useCallback, useEffect, useRef, useState } from "react"
import { useTheme } from "next-themes"

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    ux_mode: "popup"
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      type: "standard"
      size: "large"
      theme: "outline" | "filled_black"
      text: "signin_with"
      shape: "rectangular"
      logo_alignment: "left"
      locale: "pt-BR"
      width: number
    },
  ) => void
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: GoogleAccountsId
      }
    }
  }
}

interface GoogleLoginButtonProps {
  disabled: boolean
  onCredential: (credential: string) => void
}

export function GoogleLoginButton({
  disabled,
  onCredential,
}: GoogleLoginButtonProps) {
  const buttonContainerRef = useRef<HTMLDivElement>(null)
  const renderedWidthRef = useRef<number | null>(null)
  const [scriptReady, setScriptReady] = useState(false)
  const [scriptFailed, setScriptFailed] = useState(false)
  const { resolvedTheme } = useTheme()
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

  const renderButton = useCallback(() => {
    const container = buttonContainerRef.current
    const googleAccounts = window.google?.accounts.id

    if (!container || !googleAccounts || !clientId) return

    const containerWidth = Math.floor(container.getBoundingClientRect().width)
    const width = Math.min(Math.max(containerWidth || 320, 200), 400)

    // GIS changes the container height while mounting its iframe. Keep the
    // existing button unless its effective width actually changes.
    if (renderedWidthRef.current === width) return
    renderedWidthRef.current = width

    container.replaceChildren()

    googleAccounts.initialize({
      client_id: clientId,
      ux_mode: "popup",
      callback: ({ credential }) => {
        if (credential) onCredential(credential)
      },
    })

    googleAccounts.renderButton(container, {
      type: "standard",
      size: "large",
      theme: resolvedTheme === "dark" ? "filled_black" : "outline",
      text: "signin_with",
      shape: "rectangular",
      logo_alignment: "left",
      locale: "pt-BR",
      width,
    })
  }, [clientId, onCredential, resolvedTheme])

  useEffect(() => {
    if (!scriptReady) return

    renderedWidthRef.current = null
    renderButton()

    const container = buttonContainerRef.current
    if (!container || typeof ResizeObserver === "undefined") return

    let pendingFrame: number | null = null
    const observer = new ResizeObserver(() => {
      // GIS mutates the observed element. Defer those writes until the next
      // frame so they cannot trigger another resize in this delivery cycle.
      if (pendingFrame !== null) return
      pendingFrame = requestAnimationFrame(() => {
        pendingFrame = null
        renderButton()
      })
    })
    observer.observe(container)

    return () => {
      observer.disconnect()
      if (pendingFrame !== null) cancelAnimationFrame(pendingFrame)
    }
  }, [renderButton, scriptReady])

  const unavailable = scriptFailed || !clientId

  return (
    <>
      <Script
        id="google-identity-services"
        src="https://accounts.google.com/gsi/client?hl=pt-BR"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
        onError={() => setScriptFailed(true)}
      />

      <div
        className={disabled ? "pointer-events-none opacity-60" : undefined}
        aria-busy={disabled}
      >
        <div ref={buttonContainerRef} className="flex min-h-11 w-full justify-center" />
      </div>

      {unavailable && (
        <p className="text-center text-xs text-muted-foreground">
          Login com Google indisponível. Use seu e-mail e senha.
        </p>
      )}
    </>
  )
}

