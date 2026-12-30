import { useMemo, useState } from 'preact/hooks';
import type { Settings } from '../../shared/protocol';
import { request } from '../../shared/protocol';
import { validateRules, type Rule } from './rules';
import './rules-settings.css';

type Draft = Omit<Rule, 'domains' | 'minWords' | 'durationMinutes'> & {
  domains: string;
  minWords: string;
  durationMinutes: string;
};
type Undo = { rules: Rule[]; expectedRules: Rule[] };
const toDraft = (rule: Rule): Draft => ({
  ...rule,
  domains: rule.domains.join('\n'),
  minWords: String(rule.minWords),
  durationMinutes: String(rule.durationMinutes),
});
const newDraft = (): Draft => ({
  id: crypto.randomUUID(),
  name: '',
  domains: '',
  minWords: '5',
  durationMinutes: '5',
  interruptOnExpiry: true,
});
const toRule = (draft: Draft): Rule => ({
  ...draft,
  domains: draft.domains
    .split(/[\n,]/)
    .map((v) => v.trim())
    .filter(Boolean),
  minWords: Number(draft.minWords),
  durationMinutes: Number(draft.durationMinutes),
});

type Props = { rules: Rule[]; onSaved: (settings: Settings) => void };
export function RulesSettings({ rules: initialRules, onSaved }: Props) {
  const [snapshot, setSnapshot] = useState<Rule[]>();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Draft>();
  const [editingId, setEditingId] = useState<string>();
  const [inline, setInline] = useState<{
    id: string;
    field: 'minWords' | 'durationMinutes';
    value: string;
  }>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<Undo>();

  const rules = snapshot ?? initialRules;
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rules;
    return rules.filter(
      (rule) =>
        rule.name.toLowerCase().includes(query) ||
        rule.domains.some((domain) => domain.toLowerCase().includes(query)),
    );
  }, [rules, search]);

  function startEdit(rule?: Rule) {
    setSnapshot(rules);
    setForm(rule ? toDraft(rule) : newDraft());
    setEditingId(rule?.id ?? 'new');
    setInline(undefined);
    setError('');
    setNotice('');
  }
  function closeForm() {
    setForm(undefined);
    setEditingId(undefined);
    setSnapshot(undefined);
    setError('');
  }
  function patchForm(patch: Partial<Draft>) {
    setForm((current) => (current ? { ...current, ...patch } : current));
    setError('');
  }

  async function persist(nextRules: Rule[], message: string, before = rules) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const valid = validateRules(nextRules);
      const result = await request<Settings>({ type: 'settings:save', rules: valid, expectedRules: before });
      onSaved(result);
      setUndo({ rules: before, expectedRules: result.rules });
      setSearch('');
      setNotice(message);
      setInline(undefined);
      setForm(undefined);
      setEditingId(undefined);
      setSnapshot(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function saveForm() {
    if (!form) return;
    const candidate = toRule(form);
    const next =
      editingId === 'new'
        ? [...rules, candidate]
        : rules.map((rule) => (rule.id === candidate.id ? candidate : rule));
    await persist(
      next,
      'Group saved. Existing sessions won’t be affected. Changes apply to your next session.',
    );
  }
  async function removeForm() {
    if (!form || editingId === 'new') return;
    await persist(
      rules.filter((rule) => rule.id !== form.id),
      'Group removed. Removed domains are unrestricted immediately.',
    );
  }
  async function saveInline() {
    if (!inline) return;
    const next = rules.map((rule) =>
      rule.id === inline.id ? { ...rule, [inline.field]: Number(inline.value) } : rule,
    );
    await persist(
      next,
      'Rule updated. Existing sessions won’t be affected. Changes apply to your next session.',
    );
  }
  async function undoLast() {
    if (!undo) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await request<Settings>({
        type: 'settings:save',
        rules: undo.rules,
        expectedRules: undo.expectedRules,
      });
      onSaved(result);
      setUndo(undefined);
      setNotice('Change undone.');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const cancelInline = () => {
    setError('');
    setInline(undefined);
    setSnapshot(undefined);
  };
  const editorKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void saveInline();
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelInline();
    }
  };

  return (
    <div class="rules-settings">
      <div class="rules-toolbar">
        <label class="search-wrap" for="rule-search">
          <span class="sr-only">Find a site or group</span>
          <input
            id="rule-search"
            type="search"
            placeholder="Find a site or group…"
            value={search}
            onInput={(e) => setSearch(e.currentTarget.value)}
            disabled={Boolean(snapshot) || busy}
          />
        </label>
        <button type="button" onClick={() => startEdit()} disabled={Boolean(snapshot) || busy}>
          + Add group
        </button>
      </div>
      {error && (
        <p class="error rules-error" role="alert">
          {error}
        </p>
      )}
      {form && editingId === 'new' && (
        <GroupForm
          form={form}
          busy={busy}
          onPatch={patchForm}
          onSave={() => void saveForm()}
          onCancel={closeForm}
          onRemove={() => void removeForm()}
          creating
        />
      )}
      {filtered.length > 0 && (
        <div class="rules-list" role="list" aria-label="Browsing rules">
          {filtered.map((rule) => {
            const isEditing = editingId === rule.id && Boolean(form);
            const name = rule.name;
            return (
              <article class="rule-row" data-rule-id={rule.id} role="listitem" key={rule.id}>
                {isEditing && form ? (
                  <GroupForm
                    form={form}
                    busy={busy}
                    onPatch={patchForm}
                    onSave={() => void saveForm()}
                    onCancel={closeForm}
                    onRemove={() => void removeForm()}
                  />
                ) : (
                  <>
                    <div class="rule-summary">
                      <strong>{name}</strong>
                      <span class="rule-domains">{rule.domains.join(' · ')}</span>
                    </div>
                    <div class="rule-value">
                      <button
                        class="quiet value-button"
                        type="button"
                        aria-label={`Edit minimum words for ${name}`}
                        disabled={Boolean(snapshot) || busy}
                        onClick={() => {
                          setError('');
                          setNotice('');
                          setSnapshot(rules);
                          setInline({ id: rule.id, field: 'minWords', value: String(rule.minWords) });
                        }}
                      >
                        <span>
                          {rule.minWords} {rule.minWords === 1 ? 'word' : 'words'}
                        </span>
                      </button>
                    </div>
                    <div class="rule-value">
                      <button
                        class="quiet value-button"
                        type="button"
                        aria-label={`Edit access duration for ${name}`}
                        disabled={Boolean(snapshot) || busy}
                        onClick={() => {
                          setError('');
                          setNotice('');
                          setSnapshot(rules);
                          setInline({
                            id: rule.id,
                            field: 'durationMinutes',
                            value: String(rule.durationMinutes),
                          });
                        }}
                      >
                        <span>{rule.durationMinutes} min</span>
                      </button>
                    </div>
                    <p class="rule-expiry">
                      {rule.interruptOnExpiry ? 'Interrupt open tabs' : 'Ask on next visit'}
                    </p>
                    <div class="rule-edit">
                      <button
                        class="quiet edit-rule"
                        type="button"
                        aria-label={`Edit ${name}`}
                        disabled={Boolean(snapshot) || busy}
                        onClick={() => startEdit(rule)}
                      >
                        Edit
                      </button>
                    </div>
                  </>
                )}
                {inline?.id === rule.id && (
                  <div class="inline-row-editor">
                    <InlineEditor
                      id={inline.field === 'minWords' ? 'rule-words-editor' : 'rule-minutes-editor'}
                      label={inline.field === 'minWords' ? 'Minimum words' : 'Minutes'}
                      value={inline.value}
                      saveLabel={inline.field === 'minWords' ? 'Save minimum words' : 'Save access duration'}
                      busy={busy}
                      onValue={(value) => setInline({ ...inline, value })}
                      onKeyDown={editorKey}
                      onCancel={cancelInline}
                      onSave={() => void saveInline()}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      {filtered.length === 0 && !form && (
        <p class="rules-empty">
          {rules.length
            ? 'No matching groups.'
            : 'No groups yet. Add a group to choose which sites need a pause.'}
        </p>
      )}
      {notice && (
        <div class="rules-feedback" role="status">
          <span>{notice}</span>
          {undo && (
            <button
              class="quiet"
              type="button"
              disabled={Boolean(snapshot) || busy}
              onClick={() => void undoLast()}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function InlineEditor({
  id,
  label,
  value,
  saveLabel,
  busy,
  onValue,
  onKeyDown,
  onCancel,
  onSave,
}: {
  id: string;
  label: string;
  value: string;
  saveLabel: string;
  busy: boolean;
  onValue: (value: string) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div class="inline-editor">
      <label for={id}>{label}</label>
      <input
        id={id}
        type="number"
        min="1"
        step="1"
        value={value}
        onInput={(e) => onValue(e.currentTarget.value)}
        onKeyDown={onKeyDown}
        disabled={busy}
        autoFocus
      />
      <button type="button" class="quiet" onClick={onCancel} disabled={busy}>
        Cancel
      </button>
      <button type="button" class="tiny-save" aria-label={saveLabel} onClick={onSave} disabled={busy}>
        Save
      </button>
    </div>
  );
}

function GroupForm({
  form,
  busy,
  onPatch,
  onSave,
  onCancel,
  onRemove,
  creating = false,
}: {
  form: Draft;
  busy: boolean;
  onPatch: (patch: Partial<Draft>) => void;
  onSave: () => void;
  onCancel: () => void;
  onRemove: () => void;
  creating?: boolean;
}) {
  return (
    <form
      class="group-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div class="form-grid">
        <div class="form-wide">
          <label for="group-name">Group name</label>
          <input
            id="group-name"
            autoFocus
            value={form.name}
            onInput={(e) => onPatch({ name: e.currentTarget.value })}
            placeholder="Social media"
            disabled={busy}
          />
        </div>
        <div class="form-wide">
          <label for="group-domains">Sites</label>
          <textarea
            id="group-domains"
            value={form.domains}
            rows={2}
            onInput={(e) => onPatch({ domains: e.currentTarget.value })}
            placeholder={'reddit.com, x.com'}
            disabled={busy}
          />
          <p class="hint">Separate sites with commas or new lines. Subdomains are included.</p>
        </div>
        <div>
          <label for="group-min-words">Minimum words</label>
          <input
            id="group-min-words"
            type="number"
            min="1"
            step="1"
            value={form.minWords}
            onInput={(e) => onPatch({ minWords: e.currentTarget.value })}
            disabled={busy}
          />
        </div>
        <div>
          <label for="group-minutes">Minutes</label>
          <input
            id="group-minutes"
            type="number"
            min="1"
            max="525600"
            step="1"
            value={form.durationMinutes}
            onInput={(e) => onPatch({ durationMinutes: e.currentTarget.value })}
            disabled={busy}
          />
        </div>
        <div class="form-wide">
          <label for="group-expiry">When time expires</label>
          <select
            id="group-expiry"
            value={form.interruptOnExpiry ? 'interrupt' : 'next'}
            onChange={(e) => onPatch({ interruptOnExpiry: e.currentTarget.value === 'interrupt' })}
            disabled={busy}
          >
            <option value="interrupt">Interrupt open tabs</option>
            <option value="next">Ask on next visit</option>
          </select>
        </div>
      </div>
      <div class="group-form-actions">
        {!creating && (
          <button type="button" class="quiet danger" onClick={onRemove} disabled={busy}>
            Remove group
          </button>
        )}
        <span class="form-spacer" />
        <button type="button" class="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" aria-label={creating ? 'Create group' : 'Save group'} disabled={busy}>
          {creating ? 'Create group' : 'Save'}
        </button>
      </div>
    </form>
  );
}
