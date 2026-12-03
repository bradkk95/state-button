use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

/// The browser needs Reverb's public key and address to open its socket; the secret never leaves the server.
#[derive(Debug, Clone, Section)]
pub struct Reverb {
    #[env("REVERB_APP_KEY")]
    pub key: Option<String>,
    #[env("REVERB_HOST")]
    pub host: Option<String>,
    #[env("REVERB_PORT")]
    pub port: Option<String>,
    #[env("REVERB_SCHEME")]
    pub scheme: Option<String>,
}
