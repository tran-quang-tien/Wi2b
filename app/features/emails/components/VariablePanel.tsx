import type { EmailVariableGroup } from "../email-template-definitions";
import styles from "./edit-email-page.module.css";

type VariablePanelProps = {
  variableGroups: EmailVariableGroup[];
  onInsertVariable: (token: string) => void;
};

export function VariablePanel({
  variableGroups,
  onInsertVariable,
}: VariablePanelProps) {
  return (
    <s-box
      background="base"
      border="base"
      borderRadius="large"
      padding="base"
    >
      <div className={styles.variablePanel}>
        <h2 className={styles.variablesTitle}>Attributes/Variables</h2>
        <p className={styles.variablesDescription}>
          You can use these attributes in your email subject and body for
          personalization:
        </p>

        {variableGroups.map((group) => (
          <div key={group.heading} className={styles.variableGroup}>
            <h3 className={styles.variableGroupTitle}>{group.heading}</h3>
            <ul className={styles.variableList}>
              {group.variables.map((variable) => (
                <li key={variable.token} className={styles.variableListItem}>
                  <button
                    type="button"
                    className={styles.variableButton}
                    onClick={() => onInsertVariable(variable.token)}
                  >
                    {variable.token}
                  </button>
                  <span>: {variable.description}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </s-box>
  );
}
