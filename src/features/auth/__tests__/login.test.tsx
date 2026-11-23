import { act, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import LoginScreen from "../login"

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  getSession: vi.fn(),
  replace: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
}))

vi.mock("next-auth/react", () => ({
  signIn: mocks.signIn,
  getSession: mocks.getSession,
}))

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}))

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}))

vi.mock("sonner", () => ({
  toast: {
    error: mocks.toastError,
    success: mocks.toastSuccess,
  },
}))

vi.mock("@/components/shared/theme-toggle-mode", () => ({
  ModeToggle: () => null,
}))

vi.mock("next/script", async () => {
  const React = await vi.importActual<typeof import("react")>("react")

  return {
    default: function MockScript({ onReady }: { onReady?: () => void }) {
      React.useEffect(() => {
        onReady?.()
      }, [onReady])

      return null
    },
  }
})

describe("LoginScreen com Google", () => {
  let credentialCallback: ((response: { credential?: string }) => void) | null
  let notifyResize: () => void
  let frames: Map<number, FrameRequestCallback>

  const flushFrame = () => {
    const callbacks = [...frames.values()]
    frames.clear()
    act(() => callbacks.forEach((callback) => callback(0)))
  }

  beforeEach(() => {
    credentialCallback = null
    frames = new Map()
    let frameId = 0
    vi.stubGlobal("requestAnimationFrame", vi.fn((callback: FrameRequestCallback) => {
      frames.set(++frameId, callback)
      return frameId
    }))
    vi.stubGlobal("cancelAnimationFrame", vi.fn((id: number) => frames.delete(id)))
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "google-client-id")
    vi.stubGlobal(
      "ResizeObserver",
      class ResizeObserverMock {
        constructor(callback: () => void) {
          notifyResize = callback
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    localStorage.clear()
    localStorage.setItem("hasLoggedBefore", "true")
    mocks.getSession.mockResolvedValue({ completed_profile: true })

    Object.defineProperty(window, "google", {
      configurable: true,
      value: {
        accounts: {
          id: {
            initialize: vi.fn(
              (config: {
                callback: (response: { credential?: string }) => void
              }) => {
                credentialCallback = config.callback
              },
            ),
            renderButton: vi.fn(),
          },
        },
      },
    })
  })

  it("direciona os links legais para os documentos oficiais", () => {
    render(<LoginScreen />)

    const termsLink = screen.getByRole("link", { name: "Termos de Uso" })
    const privacyLink = screen.getByRole("link", {
      name: "Política de Privacidade",
    })

    expect(termsLink).toHaveAttribute("href", "/Veli_Termos_de_Uso_Oficial.pdf")
    expect(termsLink).toHaveAttribute("target", "_blank")
    expect(termsLink).toHaveAttribute("rel", "noopener noreferrer")
    expect(privacyLink).toHaveAttribute(
      "href",
      "/Veli_Politica_de_Privacidade_Oficial.pdf",
    )
    expect(privacyLink).toHaveAttribute("target", "_blank")
    expect(privacyLink).toHaveAttribute("rel", "noopener noreferrer")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.clearAllMocks()
    localStorage.clear()
  })

  it("preserva o botão em mudanças de altura e só o recria quando a largura efetiva muda", async () => {
    let width = 320
    let height = 44
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      () => ({ width, height, x: 0, y: 0, top: 0, left: 0, right: width, bottom: height, toJSON: () => ({}) }),
    )
    const renderButton = vi.mocked(window.google!.accounts.id.renderButton)
    renderButton.mockImplementation((container) => {
      container.appendChild(document.createElement("iframe"))
    })

    const { container } = render(<LoginScreen />)
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1))
    const originalButton = container.querySelector("iframe")

    act(() => {
      notifyResize()
      height = 48
      notifyResize()
      notifyResize()
    })
    expect(frames.size).toBe(1)
    flushFrame()
    expect(renderButton).toHaveBeenCalledTimes(1)
    expect(container.querySelector("iframe")).toBe(originalButton)

    act(() => {
      width = 380
      notifyResize()
    })
    expect(renderButton).toHaveBeenCalledTimes(1)
    expect(container.querySelector("iframe")).toBe(originalButton)
    flushFrame()
    expect(renderButton).toHaveBeenCalledTimes(2)
    expect(renderButton).toHaveBeenLastCalledWith(expect.any(HTMLElement), expect.objectContaining({ width: 380 }))
    expect(container.querySelector("iframe")).not.toBe(originalButton)

    act(() => {
      width = 420
      notifyResize()
      width = 460
      notifyResize()
    })
    expect(frames.size).toBe(1)
    flushFrame()
    expect(renderButton).toHaveBeenCalledTimes(3)
    expect(renderButton).toHaveBeenLastCalledWith(expect.any(HTMLElement), expect.objectContaining({ width: 400 }))
  })

  it("cancela a atualização pendente ao desmontar", async () => {
    const renderButton = vi.mocked(window.google!.accounts.id.renderButton)
    const { unmount } = render(<LoginScreen />)
    await waitFor(() => expect(renderButton).toHaveBeenCalledTimes(1))

    act(() => notifyResize())
    expect(frames.size).toBe(1)
    unmount()
    expect(frames.size).toBe(0)
    flushFrame()
    expect(renderButton).toHaveBeenCalledTimes(1)
  })

  it("cria a sessão e redireciona após receber o ID token", async () => {
    localStorage.setItem("courseSelectionCompleted", "true")
    localStorage.setItem("lastSelectedCourseId", "10")
    mocks.signIn.mockResolvedValue({ ok: true, error: null })

    render(<LoginScreen />)

    await waitFor(() => expect(credentialCallback).not.toBeNull())

    act(() => {
      credentialCallback?.({ credential: "google-id-token" })
    })

    await waitFor(() => {
      expect(mocks.signIn).toHaveBeenCalledWith("google-credentials", {
        credential: "google-id-token",
        redirect: false,
      })
      expect(mocks.replace).toHaveBeenCalledWith("/home")
    })

    expect(localStorage.getItem("courseSelectionCompleted")).toBeNull()
    expect(localStorage.getItem("lastSelectedCourseId")).toBeNull()
  })

  it("mostra o erro do backend e libera uma nova tentativa", async () => {
    mocks.signIn.mockResolvedValue({
      ok: false,
      error: "Não existe uma conta cadastrada para este e-mail.",
    })

    render(<LoginScreen />)

    await waitFor(() => expect(credentialCallback).not.toBeNull())

    act(() => {
      credentialCallback?.({ credential: "unknown-google-id-token" })
    })

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith(
        "Falha na autenticação",
        expect.objectContaining({
          description: "Não existe uma conta cadastrada para este e-mail.",
        }),
      )
      expect(screen.getByLabelText("E-mail")).toBeEnabled()
    })
  })

  it("leva para completar o perfil quando o backend sinaliza perfil incompleto", async () => {
    mocks.signIn.mockResolvedValue({ ok: true, error: null })
    mocks.getSession.mockResolvedValue({ completed_profile: false })

    render(<LoginScreen />)

    await waitFor(() => expect(credentialCallback).not.toBeNull())

    act(() => {
      credentialCallback?.({ credential: "google-id-token" })
    })

    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith("/complete-profile")
    })
  })
})
