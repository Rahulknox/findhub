import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LandingPage from '../../pages/LandingPage'
import Login from '../../pages/Login'
import AgentHub from '../../pages/AgentHub'

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { fullName: 'Aarav Sharma', role: 'student' },
    login: vi.fn(),
    logout: vi.fn(),
  }),
}))

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn((url) => {
      if (url.includes('/v1/agents/runs')) {
        return Promise.resolve({
          data: {
            agents: [
              { name: 'VisionAgent', role: 'Pixel Forensics', status: 'online' },
              { name: 'MatcherAgent', role: '4-Signal Fusion', status: 'online' },
              { name: 'VerifierAgent', role: 'Ownership Challenge', status: 'online' },
              { name: 'FraudGuardAgent', role: 'Anomaly Defense', status: 'online' },
              { name: 'RecoveryAgent', role: 'Handover & PDF', status: 'online' },
            ],
            runs: [],
          },
        })
      }
      return Promise.resolve({ data: { items: [] } })
    }),
    post: vi.fn(() => Promise.resolve({ data: {} })),
  },
}))

describe('FindHub UI Flows', () => {
  it('renders LandingPage with 5-agent mesh and hero CTA', async () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    )
    expect(screen.getByText(/NEVER LOSE/i)).toBeInTheDocument()
    expect(screen.getByText('VisionAgent')).toBeInTheDocument()
    expect(screen.getByText('RecoveryAgent')).toBeInTheDocument()
  })

  it('renders Login page with 1-click Instant Demo Access buttons', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    )
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Student' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finder' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Admin' })).toBeInTheDocument()
  })

  it('renders AgentHub with 5 online agents and VisionAgent lab', async () => {
    render(
      <MemoryRouter>
        <AgentHub />
      </MemoryRouter>
    )
    await waitFor(() => {
      expect(screen.getByText('Autonomous Agent Command Center')).toBeInTheDocument()
      expect(screen.getByText('VisionAgent')).toBeInTheDocument()
      expect(screen.getByText('FraudGuardAgent')).toBeInTheDocument()
    })
  })
})
