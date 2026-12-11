type Setting = string | number | boolean;
type Settings = Record<string, Record<string, { computed: Setting; value: Setting }>>;

export default function generate(domains: Settings[], global: Settings): Record<string, string>;
