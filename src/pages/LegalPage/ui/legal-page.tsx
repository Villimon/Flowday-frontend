import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '@/widgets/Foooter';
import { getRouteConsent, getRoutePrivacy } from '@/shared/constants/router';
import { PrivacyPolicyContent } from './privacy-policy-content';
import { ConsentContent } from './consent-content';
import styles from './legal-page.module.css';

export type LegalDocumentType = 'privacy' | 'consent';

interface LegalPageProps {
    document: LegalDocumentType;
}

export const LegalPage = memo(({ document }: LegalPageProps) => {
    const isPrivacy = document === 'privacy';

    return (
        <main className={styles.page}>
            <div className={styles.container}>
                <article className={styles.document}>
                    {isPrivacy ? <PrivacyPolicyContent /> : <ConsentContent />}
                    <Link
                        className={styles.crossLink}
                        to={isPrivacy ? getRouteConsent() : getRoutePrivacy()}
                    >
                        {isPrivacy
                            ? 'Перейти к Согласию на обработку персональных данных'
                            : 'Перейти к Политике в отношении обработки персональных данных'}
                    </Link>
                </article>
            </div>
            <Footer />
        </main>
    );
});

LegalPage.displayName = 'LegalPage';

export default LegalPage;
