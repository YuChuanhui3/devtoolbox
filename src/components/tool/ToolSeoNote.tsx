import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { getCategory } from '@/data/categories';
import { toolSeoTitle } from '@/lib/seoTemplates';
import type { ToolMeta } from '@/types/tool';

export function ToolSeoNote({ tool }: { tool: ToolMeta }) {
  const { t } = useI18n();
  const category = getCategory(tool.category);
  return (
    <section className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
      <h2>{t(toolSeoTitle(tool))}</h2>
      {category && (
        <p>
          {t({ zh: '所属分类：', en: 'Category: ' })}
          <Link to={`/category/${category.id}`} className="text-accent-strong hover:underline">
            {t(category.name)}
          </Link>
        </p>
      )}
    </section>
  );
}
