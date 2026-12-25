// components/forms/HoneypotField.tsx
// A field people never see (and screen readers skip) that bots fill in
// anyway. The API routes quietly ignore any submission where it has a value.

export default function HoneypotField({ id }: { id: string }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
      <label htmlFor={id}>Website</label>
      <input id={id} name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
