import { Moon, Sun } from "lucide-react";
export function Brand() {
  return (
    <span className="questio-brand">
      <img src="/favicon.svg" alt="" width="42" height="42" />
      <span>
        <strong>
          Questio<span>.</span>
        </strong>
        <small>PORTAL EDUCACIONAL</small>
      </span>
    </span>
  );
}
export function ThemeButton({ dark, onToggle }) {
  return (
    <button
      type="button"
      className="theme-button"
      onClick={onToggle}
      aria-label={dark ? "Ativar modo claro" : "Ativar modo escuro"}
      title={dark ? "Modo claro" : "Modo escuro"}
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

export function Footer() {
  return (
    <footer className="questio-footer">

      <div className="institutional">

        <div className="footer-institution">
          <img
            src="/institucional/ceara.png"
            alt="Governo do Estado do Ceará — Secretaria da Educação"
          />
        </div>

        <div className="footer-institution">
          <img
            src="/institucional/crede16.png"
            alt="CREDE 16 — Iguatu"
          />
        </div>

        <div className="footer-institution footer-institution--school">
          <img
            src="/institucional/eeep.png"
            alt="EEEP Alfredo Nunes de Melo — Acopiara"
          />
        </div>

      </div>

      <div>
        <b>
          © 2026 Portal Questio · Todos os direitos reservados.
        </b>

        <p>
          EEEP Alfredo Nunes de Melo · Plataforma Educacional
        </p>

        <p>
          Aplicativo desenvolvido por estudantes.
        </p>

        <p>
          Projeto independente, não oficial da SEDUC.
        </p>
      </div>

    </footer>
  );
}
