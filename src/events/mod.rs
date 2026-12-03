use laravel::event::Event;

#[derive(Event)]
pub struct ExampleEvent {
    pub id: u64,
}

#[derive(Event)]
#[event(broadcast(name = "StatePlayed", public = "state", immediately))]
pub struct StatePlayed {
    pub plays: i64,
}
