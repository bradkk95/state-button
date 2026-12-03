export interface ReverbConfig {
    key: string | null;
    host: string | null;
    port: string | null;
    scheme: string | null;
}

export interface SharedProps {
    name: string;
    reverb: ReverbConfig;
    [key: string]: unknown;
}
