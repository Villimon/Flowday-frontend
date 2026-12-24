import { LEGAL_OPERATOR } from '@/shared/constants/legal';
import styles from './legal-page.module.css';

export const OperatorRequisites = () => (
    <div className={styles.operatorBlock}>
        <p>
            <strong>Оператор:</strong> {LEGAL_OPERATOR.name}
        </p>
        <p>
            <strong>Статус:</strong> {LEGAL_OPERATOR.status}
        </p>
        <p>
            <strong>ИНН:</strong> {LEGAL_OPERATOR.inn}
        </p>
        <p>
            <strong>Email для обращений:</strong> {LEGAL_OPERATOR.email}
        </p>
        <p>
            <strong>Сайт:</strong> {LEGAL_OPERATOR.site}
        </p>
    </div>
);
