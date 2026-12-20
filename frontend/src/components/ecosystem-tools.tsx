export function FooterEcosystem() {
  return (
    <div
      style={{
        marginTop: 20,
        paddingTop: 14,
        borderTop: '1px solid hsl(216 24% 91%)',
        fontSize: 12,
        color: 'hsl(216 14% 44%)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '6px 12px',
      }}
    >
      <span>More utilities by FutureSolutionAI:</span>
      <a
        href="https://bestconvert.site"
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: 'inherit', textDecoration: 'underline' }}
      >
        BestConvert
      </a>
      <span aria-hidden="true">·</span>
      <a
        href="https://imagecustomize.site"
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: 'inherit', textDecoration: 'underline' }}
      >
        ImageCustomize
      </a>
    </div>
  );
}
