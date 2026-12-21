import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Department, Profile, Role, SFEDataStore } from '../../types/sfe';
import { computeDepartmentSnapshot } from '../../utils/calculations';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';

interface DepartmentsViewProps {
  store: SFEDataStore;
  currentRole?: Role;
  referenceDate: string;
  onAddDepartment: (dept: Omit<Department, 'id' | 'createdAt'>) => void;
  onAddMember: (member: Omit<Profile, 'id' | 'createdAt'>) => void;
}

export const DepartmentsView: React.FC<DepartmentsViewProps> = ({
  store,
  currentRole,
  referenceDate,
  onAddDepartment,
  onAddMember,
}) => {
  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: '', code: '', summary: '', responsibilities: '' });
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    email: '',
    jobTitle: '',
    departmentId: store.departments[0]?.id ?? '',
  });

  const snapshot = computeDepartmentSnapshot(store.departments, store.workOrders, referenceDate);
  const canManage = Boolean(currentRole?.canManageSettings);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Departments &amp; Structure
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Three founding departments structured to accommodate additional teams, employees, and leadership tiers as Space Float Engine grows.
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Member
            </button>
            <button
              type="button"
              onClick={() => setAddDeptOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Department
            </button>
          </div>
        )}
      </div>

      {/* Department cards */}
      <div className="grid lg:grid-cols-3 gap-6 items-stretch">
        {store.departments.map((dept) => {
          const leader = store.profiles.find((p) => p.id === dept.leaderProfileId);
          const stats = snapshot.find((s) => s.departmentId === dept.id);
          const members = store.profiles.filter((p) => p.departmentId === dept.id);
          return (
            <section
              key={dept.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{dept.code}</p>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {dept.name}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {dept.summary}
                </p>

                {leader && (
                  <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-3">
                    <Avatar src={leader.avatarUrl} name={leader.fullName} size="md" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Department Leader</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {leader.fullName}
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    Primary Responsibilities
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {dept.responsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Active</p>
                  <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {stats?.active ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Completed</p>
                  <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {stats?.completed ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Team</p>
                  <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {members.length}
                  </p>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Authority & Reporting Matrix */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Role Authority &amp; Access Matrix
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Application roles control operational access only and do not grant legal board-director status or equity ownership.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-medium">
                <th className="py-3 px-6">Role</th>
                <th className="py-3 px-4">Cross-Dept Work Orders</th>
                <th className="py-3 px-4">Approve Deliverables</th>
                <th className="py-3 px-4">Full Finance Visibility</th>
                <th className="py-3 px-4">Manage Settings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
              {store.roles.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-6 font-semibold text-slate-900 dark:text-slate-100">{r.title}</td>
                  <td className="py-3 px-4">{r.canPublishCrossDepartment ? 'Yes' : 'Own dept / propose'}</td>
                  <td className="py-3 px-4">{r.canApproveDeliverables ? 'Yes' : 'No'}</td>
                  <td className="py-3 px-4">{r.canViewAllFinance ? 'Yes' : 'Restricted'}</td>
                  <td className="py-3 px-4">{r.canManageSettings ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Department Modal */}
      <Modal open={addDeptOpen} onClose={() => setAddDeptOpen(false)} title="Add Department" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!deptForm.name.trim() || !deptForm.code.trim()) return;
            onAddDepartment({
              name: deptForm.name.trim(),
              code: deptForm.code.trim().toUpperCase(),
              leaderProfileId: store.profiles[0]?.id ?? 'prof-td',
              summary: deptForm.summary.trim() || 'Operational department.',
              responsibilities: deptForm.responsibilities
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            });
            setDeptForm({ name: '', code: '', summary: '', responsibilities: '' });
            setAddDeptOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="dept-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department name
              </label>
              <input
                id="dept-name"
                type="text"
                required
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                placeholder="e.g. Design & UX Department"
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="dept-code" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Code
              </label>
              <input
                id="dept-code"
                type="text"
                required
                value={deptForm.code}
                onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                placeholder="DES"
                className="w-full px-3 py-2 text-sm font-mono uppercase rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="dept-summary" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Summary
            </label>
            <textarea
              id="dept-summary"
              rows={2}
              value={deptForm.summary}
              onChange={(e) => setDeptForm({ ...deptForm, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div>
            <label htmlFor="dept-resp" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Responsibilities (one per line)
            </label>
            <textarea
              id="dept-resp"
              rows={3}
              value={deptForm.responsibilities}
              onChange={(e) => setDeptForm({ ...deptForm, responsibilities: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAddDeptOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Create Department
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal open={addMemberOpen} onClose={() => setAddMemberOpen(false)} title="Add Team Member" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!memberForm.fullName.trim() || !memberForm.email.trim()) return;
            onAddMember({
              fullName: memberForm.fullName.trim(),
              shortName: memberForm.fullName.trim().split(' ')[0],
              email: memberForm.email.trim(),
              roleId: 'role-staff',
              roleKey: 'staff',
              departmentId: memberForm.departmentId,
              jobTitle: memberForm.jobTitle.trim() || 'Specialist',
              avatarUrl: '',
              isFoundingMember: false,
              active: true,
              demoPasscode: 'sfe-demo',
            });
            setMemberForm({ fullName: '', email: '', jobTitle: '', departmentId: store.departments[0]?.id ?? '' });
            setAddMemberOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="mem-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Full name
            </label>
            <input
              id="mem-name"
              type="text"
              required
              value={memberForm.fullName}
              onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div>
            <label htmlFor="mem-email" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Email
            </label>
            <input
              id="mem-email"
              type="email"
              required
              value={memberForm.email}
              onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mem-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Job title
              </label>
              <input
                id="mem-title"
                type="text"
                value={memberForm.jobTitle}
                onChange={(e) => setMemberForm({ ...memberForm, jobTitle: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="mem-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Department
              </label>
              <select
                id="mem-dept"
                value={memberForm.departmentId}
                onChange={(e) => setMemberForm({ ...memberForm, departmentId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                {store.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAddMemberOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Add Member
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
