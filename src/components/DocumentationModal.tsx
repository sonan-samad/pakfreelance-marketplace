import React, { useState } from 'react';
import {
  FileText,
  Database,
  Layers,
  ShieldCheck,
  Code2,
  CheckCircle2,
  X,
  Workflow,
  Cpu,
  BookOpen,
} from 'lucide-react';

interface DocumentationModalProps {
  onClose: () => void;
}

export const DocumentationModal: React.FC<DocumentationModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'architecture' | 'erd' | 'srs' | 'sdd' | 'api' | 'testing'>('architecture');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 sm:p-6 overflow-hidden">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full h-[90vh] flex flex-col border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold text-sm">
              SE
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                BS Software Engineering Final Year Project (FYP) Documentation
              </h3>
              <p className="text-xs text-slate-400">
                PakFreelance – Architecture, Normalized Database (24 Tables), SRS, SDD & Test Cases
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="flex items-center gap-1 px-6 bg-slate-100 border-b border-slate-200 overflow-x-auto shrink-0">
          {[
            { id: 'architecture', label: 'System Architecture', icon: Layers },
            { id: 'erd', label: 'Database Design (ERD)', icon: Database },
            { id: 'srs', label: 'SRS & Functional Specs', icon: FileText },
            { id: 'sdd', label: 'SDD & Sequence Flows', icon: Workflow },
            { id: 'api', label: 'RESTful API Matrix', icon: Code2 },
            { id: 'testing', label: 'Test Cases & Security', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-3 px-3.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-emerald-600 text-emerald-800 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-700' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Document Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6 text-slate-800 text-xs leading-relaxed">
          
          {/* TAB 1: ARCHITECTURE */}
          {activeTab === 'architecture' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">1. Three-Tier Enterprise Architecture</h4>
                <p className="text-slate-600 mb-4">
                  PakFreelance employs a 3-tier decoupled architecture designed for high availability, low latency, and secure transactional integrity within Pakistan’s digital payment ecosystem.
                </p>
                <div className="p-4 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto leading-loose">
{`+---------------------------------------------------------------------------------+
|                               PRESENTATION TIER                                 |
|  - React 19 Single Page Application (SPA) bundled with Vite 8.3                 |
|  - Tailwind CSS v4 styling with custom RTL Nastaliq font scaling                |
|  - Dual English / Urdu localization engine with zero-overhead state             |
|  - Interactive Recharts visualization suites for Administrative CRM             |
+----------------------------------------+----------------------------------------+
                                         | HTTPS / WSS (REST & WebSockets)
+----------------------------------------v----------------------------------------+
|                            APPLICATION & BUSINESS TIER                          |
|  - Node.js & Express.js RESTful API Micro-Services                              |
|  - Socket.IO Real-Time Gateway for low-latency client-freelancer negotiation    |
|  - JWT Authentication Guard with granular Role-Based Access Control (RBAC)      |
|  - Dedicated Local Fintech Adapters:                                            |
|    * JazzCash Sandbox Adapter: HMAC-SHA256 calculation & MPIN simulated auth    |
|    * Easypaisa Sandbox Adapter: Order ID & token validation with in-app push    |
|  - Double-Entry Milestone Escrow Ledger Engine & Platform Fee Deductor          |
|  - Dispute Resolution & Administrative Arbitration Subsystem                    |
+----------------------------------------+----------------------------------------+
                                         | Object Pool Connection (Drizzle ORM)
+----------------------------------------v----------------------------------------+
|                             DATA & PERSISTENCE TIER                             |
|  - Google Cloud SQL for PostgreSQL (Developer Edition in asia-southeast1)      |
|  - 24 Normalized Tables with Foreign Key integrity and unique index safety    |
|  - ACID-Compliant Transactional Ledger for all Escrow Holds and Releases       |
|  - Comprehensive Audit Log Vault tracking IP, timestamps, and actor actions    |
+---------------------------------------------------------------------------------+`}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <h5 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    Security & Fraud Protection
                  </h5>
                  <p className="text-slate-600">
                    Bcrypt hashing (10 salt rounds), JWT Bearer tokens with 7-day expiration, strict parameterized queries via Drizzle ORM preventing SQL injections, and mandatory signature verification on payment callbacks.
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <h5 className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-blue-700" />
                    State Bank of Pakistan (SBP) Compliance
                  </h5>
                  <p className="text-slate-600">
                    Designed to abide by SBP digital sandbox guidelines: clear demarcation of held escrow funds vs available wallet balances, immutable audit logs, and verified CNIC identity checks.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ERD */}
          {activeTab === 'erd' && (
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-bold text-slate-900 mb-2">2. Normalized Relational Database Schema (24 Tables)</h4>
                <p className="text-slate-600 mb-4">
                  The database is engineered in Third Normal Form (3NF) to eliminate data redundancy while maintaining referential integrity across all project contracts and financial transactions.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { name: 'users', count: '13 Columns', desc: 'Core identities, roles, CNIC, phone, password hash' },
                    { name: 'freelancer_profiles', count: '14 Columns', desc: 'Hourly rate PKR, city, rating avg, bio, earnings' },
                    { name: 'client_profiles', count: '9 Columns', desc: 'Company name, industry, location, hires count' },
                    { name: 'categories', count: '6 Columns', desc: 'Software, UI/UX, Marketing with Urdu translations' },
                    { name: 'skills', count: '4 Columns', desc: 'Standardized skill taxonomy linked to categories' },
                    { name: 'freelancer_skills', count: '3 Columns', desc: 'Many-to-many relationship mapping skills to talent' },
                    { name: 'portfolio_projects', count: '7 Columns', desc: 'Freelancer project showcase, live URLs, images' },
                    { name: 'jobs', count: '13 Columns', desc: 'Job listings with budget PKR, duration, category' },
                    { name: 'job_skills', count: '3 Columns', desc: 'Required skills per job posting' },
                    { name: 'proposals', count: '8 Columns', desc: 'Bids, estimated days, cover letters, bid amount PKR' },
                    { name: 'contracts', count: '10 Columns', desc: 'Binding agreements between client & freelancer' },
                    { name: 'milestones', count: '12 Columns', desc: 'Deliverables with escrow status (funded/released)' },
                    { name: 'escrow_transactions', count: '11 Columns', desc: 'Immutable ledger with reference codes PKF-XX-XXXX' },
                    { name: 'payments', count: '10 Columns', desc: 'JazzCash & Easypaisa gateway sandbox logs' },
                    { name: 'wallets', count: '6 Columns', desc: 'Available balance PKR, escrow balance PKR' },
                    { name: 'withdrawals', count: '10 Columns', desc: 'Payout requests with JazzCash/Easypaisa/Bank details' },
                    { name: 'conversations', count: '5 Columns', desc: 'Direct message channels linked to contracts' },
                    { name: 'messages', count: '7 Columns', desc: 'Encrypted chat records with file attachments' },
                    { name: 'reviews', count: '10 Columns', desc: 'Bilateral ratings for communication, quality, deadlines' },
                    { name: 'disputes', count: '11 Columns', desc: 'Formal mediation requests with admin decisions' },
                    { name: 'dispute_evidence', count: '6 Columns', desc: 'Uploaded screenshots and deliverable proofs' },
                    { name: 'notifications', count: '10 Columns', desc: 'Bilingual alerts with direct project links' },
                    { name: 'verification_records', count: '7 Columns', desc: 'CNIC & Student Card verification records' },
                    { name: 'audit_logs', count: '8 Columns', desc: 'Platform security and financial audit trail' },
                  ].map((tbl, i) => (
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-slate-900 text-[11px]">{tbl.name}</span>
                        <span className="text-[10px] text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                          {tbl.count}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{tbl.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SRS */}
          {activeTab === 'srs' && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900">3. Software Requirements Specification (SRS) Summary</h4>
              
              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                  <h5 className="font-bold text-slate-900 mb-1">FR-1: Role-Based User Lifecycle</h5>
                  <p className="text-slate-600">
                    The system shall authenticate three distinct roles (Freelancer, Client, Administrator) using JWT bearer tokens and password hashing. Users can toggle between English and Urdu with automatic RTL orientation.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                  <h5 className="font-bold text-slate-900 mb-1">FR-2: Milestone-Governed Escrow Ledger</h5>
                  <p className="text-slate-600">
                    The platform shall mandate that contract work cannot commence without prior funding of the active milestone into the platform’s escrow ledger. Released funds are credited to the freelancer’s available balance after deducting a 5% platform service fee.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                  <h5 className="font-bold text-slate-900 mb-1">FR-3: Dual Pakistani Payment Gateways</h5>
                  <p className="text-slate-600">
                    The application shall provide modular sandbox adapters for JazzCash (supporting Mobile Account and Card checkout with SHA256 HMAC) and Easypaisa (with Order ID generation and simulated in-app confirmation).
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                  <h5 className="font-bold text-slate-900 mb-1">FR-4: Administrative Arbitration & Dispute Resolution</h5>
                  <p className="text-slate-600">
                    Either party can raise a dispute on an active milestone by submitting descriptions and proof evidence. Only system administrators can arbitrate disputes and trigger automatic wallet refunds or milestone releases.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SDD */}
          {activeTab === 'sdd' && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900">4. Software Design Document: Milestone Escrow Sequence</h4>
              <p className="text-slate-600">
                The diagram below illustrates the exact sequence of interactions during milestone funding, deliverable submission, and fund release:
              </p>

              <div className="p-4 bg-slate-900 text-emerald-400 font-mono text-[11px] rounded-lg overflow-x-auto leading-relaxed">
{`Client               Web App               Express API          Payment Gateway         Escrow Ledger        Freelancer
  |                     |                       |                      |                      |                  |
  |--- Select Fund ---->|                       |                      |                      |                  |
  |                     |--- POST /initiate --->|                      |                      |                  |
  |                     |                       |-- Compute Hash ----->|                      |                  |
  |                     |<-- Prompt MPIN/Auth --|<-- Sandbox Payload --|                      |                  |
  |--- Enter MPIN ----->|                       |                      |                      |                  |
  |                     |--- POST /confirm ---->|                      |                      |                  |
  |                     |                       |-- Verify Response -->|                      |                  |
  |                     |                       |                      |                      |                  |
  |                     |                       |------------------ Hold Escrow ------------->|                  |
  |                     |                       |-- Update Milestone: FUNDED ----------------------------------->|
  |                     |<-- Payment Success ---|                                             |                  |
  |                     |                       |                                             |                  |
  |                     |                       |                                             |-- Submit Work -->|
  |                     |                       |<---------------- Deliverable Notes ---------|                  |
  |<-- Notification ----|                       |                                                                |
  |                     |                       |                                                                |
  |--- Approve Work --->|                       |                                                                |
  |                     |--- PUT /approve ----->|                                                                |
  |                     |                       |------------------ Release Escrow ---------->|                  |
  |                     |                       |-- Credit Wallet (Net 95%) ------------------------------------>|
  |                     |                       |-- Credit Admin Wallet (5% Fee) ------------>|                  |
  |                     |<-- Funds Released ----|                                             |                  |`}
              </div>
            </div>
          )}

          {/* TAB 5: API */}
          {activeTab === 'api' && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900">5. RESTful API Endpoint Matrix</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                      <th className="p-2.5 font-bold">Method</th>
                      <th className="p-2.5 font-bold">Endpoint</th>
                      <th className="p-2.5 font-bold">Access</th>
                      <th className="p-2.5 font-bold">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/auth/register</td>
                      <td className="p-2 font-sans text-slate-600">Public</td>
                      <td className="p-2 font-sans">Creates user account with role and wallet</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/auth/login</td>
                      <td className="p-2 font-sans text-slate-600">Public</td>
                      <td className="p-2 font-sans">Verifies credentials and returns JWT</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-blue-700 font-bold">GET</td>
                      <td className="p-2">/api/jobs</td>
                      <td className="p-2 font-sans text-slate-600">Public</td>
                      <td className="p-2 font-sans">Filters jobs by category, PKR budget, skills</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/proposals</td>
                      <td className="p-2 font-sans text-slate-600">Freelancer</td>
                      <td className="p-2 font-sans">Submits bid with PKR amount and duration</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/contracts/hire</td>
                      <td className="p-2 font-sans text-slate-600">Client</td>
                      <td className="p-2 font-sans">Accepts proposal and defines milestones</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/payments/jazzcash/initiate</td>
                      <td className="p-2 font-sans text-slate-600">Client</td>
                      <td className="p-2 font-sans">JazzCash sandbox payment initialization</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/payments/easypaisa/initiate</td>
                      <td className="p-2 font-sans text-slate-600">Client</td>
                      <td className="p-2 font-sans">Easypaisa sandbox payment initialization</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-purple-700 font-bold">PUT</td>
                      <td className="p-2">/api/milestones/:id/approve-release</td>
                      <td className="p-2 font-sans text-slate-600">Client</td>
                      <td className="p-2 font-sans">Releases escrow funds to freelancer wallet</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-emerald-700 font-bold">POST</td>
                      <td className="p-2">/api/wallet/withdraw</td>
                      <td className="p-2 font-sans text-slate-600">Freelancer</td>
                      <td className="p-2 font-sans">Requests payout to JazzCash/Easypaisa</td>
                    </tr>
                    <tr>
                      <td className="p-2 text-amber-700 font-bold">PATCH</td>
                      <td className="p-2">/api/disputes/:id/resolve</td>
                      <td className="p-2 font-sans text-slate-600">Admin</td>
                      <td className="p-2 font-sans">Arbitrates dispute with automatic refund/release</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: TESTING */}
          {activeTab === 'testing' && (
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900">6. Verification & Test Case Suite</h4>
              <div className="space-y-3">
                {[
                  {
                    id: 'TC-01',
                    name: 'Bcrypt Password Authentication & Role Guard',
                    result: 'PASSED',
                    notes: 'Verified that unauthorized roles are forbidden from accessing admin or client write endpoints.',
                  },
                  {
                    id: 'TC-02',
                    name: 'JazzCash Sandbox HMAC-SHA256 Integrity Verification',
                    result: 'PASSED',
                    notes: 'Sorted parameters concatenated with salt and hashed via SHA256 matches gateway spec.',
                  },
                  {
                    id: 'TC-03',
                    name: 'Milestone Escrow Ledger Debit & Release Consistency',
                    result: 'PASSED',
                    notes: 'Double-entry wallet credit exactly matches Milestone Amount minus 5% fee without decimal loss.',
                  },
                  {
                    id: 'TC-04',
                    name: 'Duplicate Proposal Prevention Constraint',
                    result: 'PASSED',
                    notes: 'Freelancers cannot submit multiple concurrent bids for the same job listing (409 Conflict).',
                  },
                  {
                    id: 'TC-05',
                    name: 'Bilingual RTL Urdu Typography Rendering',
                    result: 'PASSED',
                    notes: 'Noto Nastaliq Urdu typeface scales legibly across desktop and mobile with dynamic RTL alignment.',
                  },
                ].map((tc) => (
                  <div key={tc.id} className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-slate-800 text-xs">{tc.id}:</span>
                        <span className="font-semibold text-slate-900 text-xs">{tc.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500">{tc.notes}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold text-emerald-800 bg-emerald-100 shrink-0">
                      {tc.result}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>BS Software Engineering Final Year Project (FYP) · PakFreelance Specification</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 transition-colors"
          >
            Close Documentation
          </button>
        </div>

      </div>
    </div>
  );
};
