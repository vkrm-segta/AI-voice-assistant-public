import Link from 'next/link';
import Logo from './Logo';

export default function Navbar() {
  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '24px 32px',
      maxWidth: '1000px',
      margin: '0 auto',
      width: '100%',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
    }}>
      <Link href="/" style={{ display: 'flex', alignItems: 'center' }}>
        <Logo height={32} />
      </Link>

      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        <Link href="/admin" className="nav-link" style={{ fontSize: '0.85rem' }}>
          Admin Portal
        </Link>
        <a
          href="https://keymouseit.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="nav-link"
        >
          keymouseit.com ↗
        </a>
      </div>
    </header>
  );
}

