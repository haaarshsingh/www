<img width="1200" height="630" alt="image" src="https://github.com/user-attachments/assets/a2a6f781-bbfe-44c7-bf44-be3db7d02cb0" />

## Quickstart

Clone the website locally:

```
git clone https://github.com/haaarshsingh/www.git
```

### Setting up the project

```bash
cd www

# Install dependencies
bun install
```

### Starting server

```bash
bun dev
```

Server should now be running on [localhost](https://localhost:3000).

### Database

This website uses [Upstash](https://upstash.com) to store the location of the last visitor. Sign up for an account, and replace the following API keys in `.env.EXAMPLE` with your own:

```
UPSTASH_REDIS_REST_URL=""
UPSTASH_REDIS_REST_TOKEN=""
```

### Music

The music card shows what I'm currently (or was last) listening to. [ListenBrainz](https://listenbrainz.org) records plays from a linked Spotify account and exposes them through a free API that needs no key. Create a ListenBrainz account, connect Spotify under Settings > Connect services, and add your username to `.env.EXAMPLE`:

```
LISTENBRAINZ_USERNAME=""
```

## Forking

This project is licensed with the "[Do What The Fck You Want To Public License (wtfpl)](https://choosealicense.com/licenses/wtfpl/)" license, and the permissions/limitations are pretty self explanatory. Attribution isn't required, but I'd appreciate it.
